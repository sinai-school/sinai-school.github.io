import UIKit
import BackgroundTasks
import UserNotifications

@main
final class AppDelegate: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    var window: UIWindow?
    private var root: WebController? { window?.rootViewController as? WebController }

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        UserDefaults.standard.register(defaults: ["lock_enabled": false])
        UNUserNotificationCenter.current().delegate = self
        BGTaskScheduler.shared.register(forTaskWithIdentifier: Poller.taskId, using: nil) { task in
            if let t = task as? BGAppRefreshTask { Poller.handle(t) } else { task.setTaskCompleted(success: true) }
        }
        // الإشعارات الفورية: إذا الإذن موجود نطلب رمز الجهاز من آبل (كل فتحة — آبل ترجع نفس الرمز)
        UNUserNotificationCenter.current().getNotificationSettings { s in
            if s.authorizationStatus == .authorized || s.authorizationStatus == .provisional {
                DispatchQueue.main.async { application.registerForRemoteNotifications() }
            }
        }
        let w = UIWindow(frame: UIScreen.main.bounds)
        w.backgroundColor = Theme.green
        w.rootViewController = WebController()
        w.makeKeyAndVisible()
        window = w
        // للصور والاختبار: -role s|t|a يفتح الشاشة المطلوبة مباشرة
        let args = ProcessInfo.processInfo.arguments
        if let i = args.firstIndex(of: "-role"), i + 1 < args.count { (w.rootViewController as? WebController)?.openRole(args[i + 1]) }
        // لصور المتجر: -demo <تبويب> يدخل بالحساب التجريبي للطالب ويفتح التبويب
        if let i = args.firstIndex(of: "-demo"), i + 1 < args.count { (w.rootViewController as? WebController)?.demo(tab: args[i + 1]) }
        return true
    }

    // ضغط مطوّل على أيقونة التطبيق: الطلاب / المدرسون / إدارة المدرسة
    func application(_ application: UIApplication, performActionFor shortcutItem: UIApplicationShortcutItem, completionHandler: @escaping (Bool) -> Void) {
        root?.openRole(String(shortcutItem.type.suffix(1)))
        completionHandler(true)
    }

    // روابط sinai://open/s (أو t / a)
    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        guard url.scheme == "sinai" else { return false }
        let last = url.pathComponents.last ?? url.host ?? ""
        if ["s", "t", "a"].contains(last) { root?.openRole(last) }
        else if last == "notes" { root?.openNotes() }
        return true
    }

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        Push.setToken(deviceToken)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {}

    func applicationWillResignActive(_ application: UIApplication) { root?.willResign() }
    func applicationDidBecomeActive(_ application: UIApplication) { root?.didBecomeActive(); Push.sync() }
    func applicationDidEnterBackground(_ application: UIApplication) {
        root?.didEnterBackground()
        Poller.schedule()
    }

    // الإشعار والتطبيق مفتوح: يظهر بصوت
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        if #available(iOS 14.0, *) { completionHandler([.banner, .list, .sound]) } else { completionHandler([.alert, .sound]) }
    }

    // الضغط على الإشعار يفتح التبليغات
    func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse, withCompletionHandler completionHandler: @escaping () -> Void) {
        root?.openNotes()
        completionHandler()
    }
}

enum Theme {
    static let green = UIColor(red: 12 / 255, green: 54 / 255, blue: 47 / 255, alpha: 1)
    static let greenLight = UIColor(red: 24 / 255, green: 92 / 255, blue: 78 / 255, alpha: 1)
    static let gold = UIColor(red: 224 / 255, green: 196 / 255, blue: 124 / 255, alpha: 1)
    static let cream = UIColor(red: 246 / 255, green: 237 / 255, blue: 210 / 255, alpha: 1)

    static func font(_ size: CGFloat, _ weight: UIFont.Weight = .regular) -> UIFont {
        let base = UIFont.systemFont(ofSize: size, weight: weight)
        if let d = base.fontDescriptor.withDesign(.rounded) { return UIFont(descriptor: d, size: size) }
        return base
    }
}
