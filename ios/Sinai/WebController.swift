import UIKit
import WebKit
import UserNotifications

/// الشاشة الرئيسية: نظام المدرسة داخل واجهة آيفون أصلية (شاشة بدء، قفل Face ID، مشاركة وطباعة ومسح مستندات أصلية،
/// إشعارات، عمل بدون إنترنت). نفس جسر تطبيق الأندرويد (window.SinaiApp) حتى الصفحة تتعامل وياه بنفس الطريقة.
final class WebController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    static let home = URL(string: "https://sinai-school.github.io/")!
    static let bound = ["sinai-school.github.io", "sinai.7svyn82yzr.workers.dev", "cdnjs.cloudflare.com"]

    private(set) var web: WKWebView!
    private let bottomFill = UIView()
    private var splash: SplashView?
    private var offline: OfflineView?
    private var lock: LockView?
    private var privacyCover: UIView?
    private var loadedOnce = false
    private var ready = false
    private var usingCache = false
    private var queue: [String] = []
    private var lastTap = Date.distantPast
    private var bgSince: Date?
    private lazy var files = NativeFiles(host: self)
    private let tapGen = UIImpactFeedbackGenerator(style: .light)

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = Theme.green
        view.semanticContentAttribute = .forceRightToLeft

        let cfg = WKWebViewConfiguration()
        if #available(iOS 14.0, *) { cfg.limitsNavigationsToAppBoundDomains = true }
        cfg.websiteDataStore = .default()
        cfg.allowsInlineMediaPlayback = true
        cfg.mediaTypesRequiringUserActionForPlayback = []
        cfg.applicationNameForUserAgent = "SinaiSchoolApp/2 SinaiIOS/1"
        cfg.dataDetectorTypes = []
        let uc = WKUserContentController()
        uc.add(WeakHandler(self), name: "sinai")
        uc.addUserScript(WKUserScript(source: BridgeJS.start, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        uc.addUserScript(WKUserScript(source: BridgeJS.end, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        cfg.userContentController = uc

        web = WKWebView(frame: .zero, configuration: cfg)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsLinkPreview = false
        web.allowsBackForwardNavigationGestures = true
        web.isOpaque = false
        web.backgroundColor = Theme.green
        web.scrollView.backgroundColor = Theme.green
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.translatesAutoresizingMaskIntoConstraints = false
        bottomFill.backgroundColor = Theme.green
        bottomFill.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(bottomFill)
        view.addSubview(web)
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor),
            bottomFill.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            bottomFill.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            bottomFill.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            bottomFill.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.bottomAnchor),
        ])

        let s = SplashView(frame: view.bounds)
        s.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(s)
        splash = s
        s.animateIn()
        DispatchQueue.main.asyncAfter(deadline: .now() + 9) { [weak self] in self?.hideSplash() }

        if AppLock.enabled { showLock() }
        load()
    }

    private func load() {
        usingCache = false
        if !Reach.online, let html = SiteCache.shared.index() {
            usingCache = true
            web.loadHTMLString(html, baseURL: Self.home)
        } else {
            web.load(URLRequest(url: Self.home, cachePolicy: .useProtocolCachePolicy, timeoutInterval: 25))
        }
    }

    // MARK: - JavaScript

    func js(_ code: String) {
        if ready { web.evaluateJavaScript(code, completionHandler: nil) } else { queue.append(code) }
    }

    func openRole(_ r: String) {
        guard ["s", "t", "a"].contains(r) else { return }
        js("""
        (function(){var r='\(r)',n=0;function go(){if(window.lgPick&&document.getElementById('lgpick')){try{lgPick(r)}catch(e){}return true}return false}
        if(!go()){var t=setInterval(function(){if(go()||++n>60)clearInterval(t)},250)}})()
        """)
    }

    private var demoMode = false

    func demo(tab: String) {
        demoMode = true
        let t = tab.filter { $0.isLetter }
        js("""
        (function(){var n=0,t=setInterval(function(){if(++n>80){clearInterval(t);return}
        if(typeof PS!=='undefined'&&PS&&PS.key==='tst-s'&&PS.stage==='in'){clearInterval(t);var k=0,c=setInterval(function(){document.querySelectorAll('.pop204,#nm206,#miss215').forEach(function(p){var o=p;while(o.parentElement&&o.parentElement!==document.body)o=o.parentElement;o.remove()});if(++k==8){PS.tab='\(t)';prender();window.scrollTo(0,0)}},250);return}
        if(window.lgPick&&document.getElementById('lgu')&&!window.__dm){window.__dm=1;try{lgPick('s')}catch(e){}setTimeout(function(){document.getElementById('lgu').value='test';document.getElementById('lgp').value='1234';document.getElementById('lgbtn').click()},600)}},300)})()
        """)
    }

    func openNotes() {
        js("setTimeout(function(){window.nt91Open&&window.nt91Open()},600)")
    }

    // MARK: - App life cycle

    func willResign() {
        guard AppLock.enabled, privacyCover == nil else { return }
        // الحساب ما يبين بقائمة التطبيقات المفتوحة
        let v = UIVisualEffectView(effect: UIBlurEffect(style: .systemThickMaterialDark))
        v.frame = view.bounds
        v.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        let logo = UIImageView(image: UIImage(named: "Logo"))
        logo.contentMode = .scaleAspectFit
        logo.translatesAutoresizingMaskIntoConstraints = false
        v.contentView.addSubview(logo)
        NSLayoutConstraint.activate([
            logo.centerXAnchor.constraint(equalTo: v.centerXAnchor),
            logo.centerYAnchor.constraint(equalTo: v.centerYAnchor),
            logo.widthAnchor.constraint(equalToConstant: 150),
            logo.heightAnchor.constraint(equalToConstant: 150),
        ])
        view.addSubview(v)
        privacyCover = v
    }

    func didEnterBackground() { bgSince = Date() }

    func didBecomeActive() {
        privacyCover?.removeFromSuperview()
        privacyCover = nil
        if AppLock.enabled, lock == nil, let t = bgSince, Date().timeIntervalSince(t) > 60 { showLock() }
        bgSince = nil
        if lock != nil { lock?.tryUnlock() }
        AppLock.offerOnce(from: self)
        if ready {
            web.evaluateJavaScript("window.__chkUpd&&window.__chkUpd()", completionHandler: nil)
            refreshSite(force: false)
            syncNotifyState()
        }
        UIApplication.shared.applicationIconBadgeNumber = 0
    }

    private func showLock() {
        guard lock == nil else { return }
        let l = LockView(frame: view.bounds)
        l.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        l.onUnlock = { [weak self] in
            guard let self = self, let l = self.lock else { return }
            self.lock = nil
            UIView.animate(withDuration: 0.3, animations: { l.alpha = 0; l.transform = CGAffineTransform(scaleX: 1.06, y: 1.06) }) { _ in l.removeFromSuperview() }
        }
        view.addSubview(l)
        lock = l
        l.tryUnlock()
    }

    private func hideSplash() {
        guard let s = splash else { return }
        splash = nil
        s.animateOut()
        if let l = lock { view.bringSubviewToFront(l) }
    }

    // MARK: - Navigation

    static func isBound(_ host: String) -> Bool {
        let h = host.lowercased()
        return bound.contains { h == $0 || h.hasSuffix("." + $0) }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let u = action.request.url else { decisionHandler(.allow); return }
        let s = (u.scheme ?? "").lowercased()
        if ["about", "blob", "data", "javascript"].contains(s) { decisionHandler(.allow); return }
        if s == "http" || s == "https" {
            if let h = u.host, Self.isBound(h) {
                if action.targetFrame == nil { webView.load(action.request); decisionHandler(.cancel); return }
                decisionHandler(.allow); return
            }
            if action.targetFrame != nil && action.targetFrame?.isMainFrame == false { decisionHandler(.allow); return }
        }
        // واتساب، تيليجرام، فيسبوك، الهاتف، البريد… تنفتح بتطبيقاتها
        UIApplication.shared.open(u, options: [:], completionHandler: nil)
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = action.request.url {
            if let h = u.host, Self.isBound(h) { webView.load(action.request) }
            else if u.scheme != "about" { UIApplication.shared.open(u, options: [:], completionHandler: nil) }
        }
        return nil
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        ready = true
        offline?.removeFromSuperview()
        offline = nil
        let q = queue
        queue = []
        q.forEach { webView.evaluateJavaScript($0, completionHandler: nil) }
        if !loadedOnce {
            loadedOnce = true
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.35) { [weak self] in self?.hideSplash() }
        }
        if !usingCache { refreshSite(force: false) }
        syncNotifyState()
        sampleBottomColor()
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { failed(error) }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { failed(error) }

    private func failed(_ error: Error) {
        let e = error as NSError
        if e.code == NSURLErrorCancelled || (e.domain == "WebKitErrorDomain" && (e.code == 102 || e.code == 204)) { return }
        if !usingCache, let html = SiteCache.shared.index() {
            usingCache = true
            web.loadHTMLString(html, baseURL: Self.home)
            return
        }
        hideSplash()
        guard offline == nil else { return }
        let o = OfflineView(frame: view.bounds)
        o.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        o.onRetry = { [weak self] in self?.load() }
        view.addSubview(o)
        offline = o
        if let l = lock { view.bringSubviewToFront(l) }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        ready = false
        webView.reload()
    }

    private func sampleBottomColor() {
        web.evaluateJavaScript("(function(){var e=document.querySelector('.tabs,.bnav,nav')||document.body;return getComputedStyle(document.body).backgroundColor})()") { [weak self] r, _ in
            guard let s = r as? String, let c = UIColor(css: s) else { return }
            self?.bottomFill.backgroundColor = c
        }
    }

    // MARK: - Native offline copy

    private func refreshSite(force: Bool) {
        SiteCache.shared.refresh(force: force) { [weak self] nv in
            let v = nv.replacingOccurrences(of: "'", with: "")
            self?.web.evaluateJavaScript("(function(){var v='\(v)';if(window.APP_VER&&window.APP_VER!==v&&v.indexOf(window.APP_VER+'-')!==0){try{localStorage.removeItem('rl86v')}catch(e){}if(window.__siteReady)window.__siteReady(v);else if(window.__chkUpd)window.__chkUpd()}})()", completionHandler: nil)
        }
    }

    // MARK: - Bridge

    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let d = message.body as? [String: Any], let op = d["op"] as? String else { return }
        switch op {
        case "tap":
            if Date().timeIntervalSince(lastTap) > 0.08 { lastTap = Date(); tapGen.impactOccurred(intensity: 0.6) }
        case "ok":
            UINotificationFeedbackGenerator().notificationOccurred(.success)
        case "share":
            files.share(name: d["name"] as? String ?? "file", dataURL: d["data"] as? String ?? "")
        case "pick":
            files.pick(multi: d["multi"] as? Bool ?? false, accept: d["accept"] as? String ?? "", capture: d["capture"] as? Bool ?? false)
        case "print":
            printPage()
        case "notify":
            Notifier.show(title: d["t"] as? String ?? "إعدادية سيناء", body: d["b"] as? String ?? "", id: UUID().uuidString)
        case "enableNotify":
            if demoMode { break }
            Notifier.request { [weak self] _ in self?.syncNotifyState() }
        case "setPoll":
            Poller.configure(url: d["url"] as? String ?? "", body: d["body"] as? String ?? "")
        case "knownIds":
            Poller.addKnown(d["ids"] as? String ?? "")
        case "stopPoll":
            Poller.stop()
        case "siteUpdate":
            refreshSite(force: true)
        case "settings":
            if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) }
        default:
            break
        }
    }

    private func syncNotifyState() {
        UNUserNotificationCenter.current().getNotificationSettings { [weak self] s in
            let ok = s.authorizationStatus == .authorized || s.authorizationStatus == .provisional
            DispatchQueue.main.async { self?.web.evaluateJavaScript("window.SinaiApp&&(SinaiApp._n.can=\(ok))", completionHandler: nil) }
        }
    }

    private func printPage() {
        let pc = UIPrintInteractionController.shared
        let info = UIPrintInfo(dictionary: nil)
        info.outputType = .general
        info.jobName = "إعدادية سيناء للبنين"
        pc.printInfo = info
        pc.printFormatter = web.viewPrintFormatter()
        pc.present(animated: true) { [weak self] _, _, _ in
            self?.web.evaluateJavaScript("window.dispatchEvent(new Event('afterprint'))", completionHandler: nil)
        }
    }

    // MARK: - alert / confirm / prompt بنوافذ آيفون أصلية

    func top() -> UIViewController {
        var t: UIViewController = self
        while let p = t.presentedViewController, !p.isBeingDismissed { t = p }
        return t
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "حسناً", style: .default) { _ in completionHandler() })
        top().present(a, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "إلغاء", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "موافق", style: .default) { _ in completionHandler(true) })
        top().present(a, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        a.addTextField { $0.text = defaultText; $0.textAlignment = .right }
        a.addAction(UIAlertAction(title: "إلغاء", style: .cancel) { _ in completionHandler(nil) })
        a.addAction(UIAlertAction(title: "موافق", style: .default) { _ in completionHandler(a.textFields?.first?.text ?? "") })
        top().present(a, animated: true)
    }
}

/// يمنع WKUserContentController من مسك الشاشة للأبد
final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ t: WKScriptMessageHandler) { target = t }
    func userContentController(_ uc: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(uc, didReceive: message)
    }
}

extension UIColor {
    /// "rgb(12, 54, 47)" أو "rgba(…)"
    convenience init?(css: String) {
        let nums = css.components(separatedBy: CharacterSet(charactersIn: "0123456789.").inverted).filter { !$0.isEmpty }.compactMap { Double($0) }
        guard nums.count >= 3 else { return nil }
        let a = nums.count >= 4 ? nums[3] : 1
        if a < 0.05 { return nil }
        self.init(red: CGFloat(nums[0] / 255), green: CGFloat(nums[1] / 255), blue: CGFloat(nums[2] / 255), alpha: 1)
    }
}
