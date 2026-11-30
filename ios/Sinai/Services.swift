import UIKit
import BackgroundTasks
import UserNotifications
import LocalAuthentication
import Network

// MARK: - الاتصال

enum Reach {
    private static let monitor: NWPathMonitor = {
        let m = NWPathMonitor()
        m.start(queue: DispatchQueue(label: "reach"))
        return m
    }()
    static var online: Bool { monitor.currentPath.status != .unsatisfied }
    static func start() { _ = monitor }
}

// MARK: - نسخة كاملة من النظام داخل التطبيق (تفتح فوراً بدون إنترنت)

final class SiteCache {
    static let shared = SiteCache()
    private let base = WebController.home
    private var busy = false
    private var last = Date.distantPast
    private let dir: URL = {
        let d = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("site", isDirectory: true)
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }()
    private var file: URL { dir.appendingPathComponent("index.html") }
    private var saved: String {
        get { UserDefaults.standard.string(forKey: "site_v") ?? "" }
        set { UserDefaults.standard.set(newValue, forKey: "site_v") }
    }

    init() { Reach.start() }

    func index() -> String? {
        guard let d = try? Data(contentsOf: file), d.count > 200_000 else { return nil }
        return String(data: d, encoding: .utf8)
    }

    static func same(_ a: String, _ b: String) -> Bool {
        if a.isEmpty || b.isEmpty { return false }
        return a == b || a.hasPrefix(b + "-") || b.hasPrefix(a + "-")
    }

    /// v285: نسخة أحدث فعلاً (رقم v ثم الحرف ثم الوقت) — رد قديم من خادم CDN ما ينكتب فوق الجديد
    static func key(_ s: String) -> (Int, String, Int)? {
        guard let r = s.range(of: #"v(\d+)([a-z]*)(-(\d+))?"#, options: .regularExpression) else { return nil }
        let m = String(s[r].dropFirst())
        let num = Int(m.prefix(while: { $0.isNumber })) ?? 0
        let rest = m.drop(while: { $0.isNumber })
        let letters = String(rest.prefix(while: { $0.isLetter }))
        let ts = Int(rest.drop(while: { $0.isLetter }).dropFirst()) ?? 0
        return (num, letters, ts)
    }
    static func newer(_ a: String, _ b: String) -> Bool {
        if a.isEmpty { return false }
        if b.isEmpty { return true }
        if same(a, b) { return false }
        guard let x = key(a), let y = key(b) else { return a != b }
        if x.0 != y.0 { return x.0 > y.0 }
        if x.1 != y.1 { return x.1 > y.1 }
        return x.2 > y.2
    }

    private func get(_ path: String, timeout: TimeInterval, done: @escaping (Data?) -> Void) {
        var r = URLRequest(url: URL(string: path + (path.contains("?") ? "&" : "?") + "t=\(Int(Date().timeIntervalSince1970 * 1000))", relativeTo: base)!)
        r.cachePolicy = .reloadIgnoringLocalCacheData
        r.timeoutInterval = timeout
        URLSession.shared.dataTask(with: r) { d, resp, _ in
            done((resp as? HTTPURLResponse)?.statusCode == 200 ? d : nil)
        }.resume()
    }

    /// يقارن version.json ويحدّث النسخة المحفوظة إذا تغيّرت. done(النسخة الجديدة)
    func refresh(force: Bool, done: @escaping (String) -> Void) {
        if busy || (!force && Date().timeIntervalSince(last) < 60) || !Reach.online { return }
        busy = true
        last = Date()
        get("version.json", timeout: 15) { [weak self] d in
            guard let self = self else { return }
            var remote = ""
            if let d = d, let j = try? JSONSerialization.jsonObject(with: d) as? [String: Any], let v = j["v"] as? String { remote = v }
            if self.index() != nil && !SiteCache.newer(remote, self.saved) { self.busy = false; return }
            self.get("index.html", timeout: 120) { page in
                defer { self.busy = false }
                guard let page = page, page.count > 200_000, let t = String(data: page, encoding: .utf8), t.contains("</html>"),
                      let r = t.range(of: #"window\.APP_VER="([^"]*)""#, options: .regularExpression) else { return }
                let v = String(t[r]).replacingOccurrences(of: "window.APP_VER=\"", with: "").replacingOccurrences(of: "\"", with: "")
                if self.index() != nil && !SiteCache.newer(v, self.saved) { return }
                do { try page.write(to: self.file, options: .atomic) } catch { return }
                let old = self.saved
                self.saved = v
                if !old.isEmpty && !SiteCache.same(old, v) { DispatchQueue.main.async { done(v) } }
            }
        }
    }
}

// MARK: - الإشعارات

enum Notifier {
    static func request(_ done: @escaping (Bool) -> Void) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { ok, _ in
            DispatchQueue.main.async {
                if ok { UIApplication.shared.registerForRemoteNotifications() }
                done(ok)
            }
        }
    }

    static func show(title: String, body: String, id: String) {
        let c = UNMutableNotificationContent()
        c.title = title
        c.body = body
        c.sound = .default
        c.threadIdentifier = "notes"
        if #available(iOS 15.0, *) { c.interruptionLevel = .timeSensitive }
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: id, content: c, trigger: nil))
    }
}

/// يفحص التبليغات الجديدة بالخلفية (آيفون يقرر التوقيت) ويطلّع إشعار بصوت — نفس عمل PollWorker بالأندرويد
enum Poller {
    static let taskId = "iq.sinai.school.poll"
    private static let d = UserDefaults.standard

    static func configure(url: String, body: String) {
        guard !url.isEmpty, !body.isEmpty else { return }
        d.set(url, forKey: "poll_url")
        d.set(body, forKey: "poll_body")
        schedule()
        Push.sync()
    }

    static func addKnown(_ csv: String) {
        var s = Set(d.stringArray(forKey: "poll_known") ?? [])
        csv.split(separator: ",").forEach { s.insert(String($0)) }
        d.set(Array(s.suffix(3000)), forKey: "poll_known")
        d.set(true, forKey: "poll_init")
    }

    static func stop() {
        Push.unregister()
        ["poll_url", "poll_body", "poll_known", "poll_init"].forEach { d.removeObject(forKey: $0) }
        BGTaskScheduler.shared.cancel(taskRequestWithIdentifier: taskId)
    }

    static func schedule() {
        guard d.string(forKey: "poll_url") != nil else { return }
        let r = BGAppRefreshTaskRequest(identifier: taskId)
        r.earliestBeginDate = Date(timeIntervalSinceNow: 15 * 60)
        try? BGTaskScheduler.shared.submit(r)
    }

    static func handle(_ task: BGAppRefreshTask) {
        schedule()
        let t = check { task.setTaskCompleted(success: true) }
        task.expirationHandler = { t?.cancel() }
    }

    @discardableResult
    static func check(done: @escaping () -> Void) -> URLSessionDataTask? {
        guard let u = d.string(forKey: "poll_url"), let url = URL(string: u), let body = d.string(forKey: "poll_body") else { done(); return nil }
        var r = URLRequest(url: url)
        r.httpMethod = "POST"
        r.setValue("text/plain;charset=utf-8", forHTTPHeaderField: "Content-Type")
        r.httpBody = body.data(using: .utf8)
        r.timeoutInterval = 25
        let t = URLSession.shared.dataTask(with: r) { data, _, _ in
            defer { done() }
            guard let data = data, let j = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else { return }
            if let err = j["err"] as? String, ["wrong", "wrongnid", "notreg", "locked", "neednid"].contains(err) {
                ["poll_url", "poll_body"].forEach { d.removeObject(forKey: $0) }
                return
            }
            guard let notes = j["notes"] as? [[String: Any]] else { return }
            var known = Set(d.stringArray(forKey: "poll_known") ?? [])
            let first = !d.bool(forKey: "poll_init")
            var shown = 0
            for n in notes {
                guard let id = n["id"] as? String, !id.isEmpty else { continue }
                // الإشعارات الفورية من آبل شغّالة لهذا الحساب: ما نكرر نفس التبليغ بإشعار محلي
                if first || known.contains(id) || shown >= 3 || Push.live { known.insert(id); continue }
                known.insert(id)
                let from = n["from"] as? String ?? ""
                let title = n["title"] as? String ?? "تبليغ جديد"
                var b = n["body"] as? String ?? ""
                if b.count > 300 { b = String(b.prefix(300)) + "…" }
                Notifier.show(title: (from.isEmpty ? "" : from + ": ") + title, body: b, id: id)
                shown += 1
            }
            d.set(Array(known.suffix(3000)), forKey: "poll_known")
            d.set(true, forKey: "poll_init")
        }
        t.resume()
        return t
    }
}

// MARK: - الإشعارات الفورية (APNs)

/// رمز الجهاز من آبل ينرسل لخادم المدرسة (a:"apns") بنفس بيانات دخول الحساب (poll_body)،
/// فالخادم يرسل التبليغ فوراً حتى لو التطبيق مسدود. الخروج من الحساب يشيل الرمز من الخادم.
enum Push {
    private static let d = UserDefaults.standard

    static var live: Bool {
        guard d.bool(forKey: "apns_live"), let sent = d.string(forKey: "apns_sent") else { return false }
        return sent == key()
    }

    private static func key() -> String {
        (d.string(forKey: "apns_tok") ?? "") + "|" + (d.string(forKey: "poll_body") ?? "")
    }

    static func setToken(_ data: Data) {
        let tok = data.map { String(format: "%02x", $0) }.joined()
        if d.string(forKey: "apns_tok") != tok { d.set(tok, forKey: "apns_tok") }
        sync()
    }

    /// يرسل الرمز للخادم إذا تغيّر الرمز أو الحساب (أو آخر إرسال قبل أكثر من يوم)
    static func sync() {
        guard let tok = d.string(forKey: "apns_tok"), !tok.isEmpty,
              let u = d.string(forKey: "poll_url"), let body = d.string(forKey: "poll_body") else { return }
        let k = key(), last = d.double(forKey: "apns_at")
        if d.string(forKey: "apns_sent") == k, Date().timeIntervalSince1970 - last < 86400 { return }
        post(url: u, body: body, tok: tok, del: false) { j in
            guard let j = j else { return }
            if j["ok"] != nil {
                d.set(k, forKey: "apns_sent")
                d.set(Date().timeIntervalSince1970, forKey: "apns_at")
                d.set((j["live"] as? Int ?? 0) == 1, forKey: "apns_live")
            } else if let err = j["err"] as? String, ["wrong", "wrongnid", "notreg", "locked", "neednid"].contains(err) {
                ["apns_sent", "apns_live"].forEach { d.removeObject(forKey: $0) }
            }
        }
    }

    static func unregister() {
        defer { ["apns_sent", "apns_live", "apns_at"].forEach { d.removeObject(forKey: $0) } }
        guard let tok = d.string(forKey: "apns_tok"), !tok.isEmpty,
              let u = d.string(forKey: "poll_url"), let body = d.string(forKey: "poll_body") else { return }
        post(url: u, body: body, tok: tok, del: true) { _ in }
    }

    private static func post(url u: String, body: String, tok: String, del: Bool, done: @escaping ([String: Any]?) -> Void) {
        guard let url = URL(string: u), let bd = body.data(using: .utf8),
              var j = try? JSONSerialization.jsonObject(with: bd) as? [String: Any] else { done(nil); return }
        j["a"] = "apns"; j["tok"] = tok
        if del { j["del"] = 1 }
        var r = URLRequest(url: url)
        r.httpMethod = "POST"
        r.setValue("text/plain;charset=utf-8", forHTTPHeaderField: "Content-Type")
        r.httpBody = try? JSONSerialization.data(withJSONObject: j)
        r.timeoutInterval = 25
        URLSession.shared.dataTask(with: r) { data, _, _ in
            let o = data.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }
            DispatchQueue.main.async { done(o) }
        }.resume()
    }
}

// MARK: - قفل التطبيق بـ Face ID

enum AppLock {
    static var enabled: Bool { UserDefaults.standard.bool(forKey: "lock_enabled") }

    static var kind: String {
        let c = LAContext()
        _ = c.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil)
        switch c.biometryType {
        case .faceID: return "Face ID"
        case .touchID: return "Touch ID"
        default: return "رمز الجهاز"
        }
    }

    static var available: Bool { LAContext().canEvaluatePolicy(.deviceOwnerAuthentication, error: nil) }

    static func auth(_ done: @escaping (Bool) -> Void) {
        let c = LAContext()
        c.localizedCancelTitle = "إلغاء"
        c.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: "افتح حسابك في تطبيق إعدادية سيناء") { ok, _ in
            DispatchQueue.main.async { done(ok) }
        }
    }

    /// يُعرض مرة واحدة (من الفتحة الثالثة): «حماية حسابك بـ Face ID؟» — ويتغيّر بعدها من إعدادات الآيفون
    static func offerOnce(from vc: UIViewController) {
        let d = UserDefaults.standard
        let n = d.integer(forKey: "opens") + 1
        d.set(n, forKey: "opens")
        guard n >= 3, !d.bool(forKey: "lock_offered"), !enabled, available, vc.presentedViewController == nil else { return }
        d.set(true, forKey: "lock_offered")
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
            let a = UIAlertController(title: "حماية حسابك بـ \(kind)", message: "يمكن قفل التطبيق بحيث لا يفتحه غيرك. يمكنك تغيير ذلك لاحقاً من إعدادات الآيفون ← إعدادية سيناء.", preferredStyle: .alert)
            a.addAction(UIAlertAction(title: "ليس الآن", style: .cancel))
            a.addAction(UIAlertAction(title: "تفعيل", style: .default) { _ in
                auth { ok in if ok { d.set(true, forKey: "lock_enabled"); UINotificationFeedbackGenerator().notificationOccurred(.success) } }
            })
            (vc as? WebController)?.top().present(a, animated: true)
        }
    }
}
