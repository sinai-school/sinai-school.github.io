import UIKit

/// خلفية رسمية: أخضر المدرسة بتدرّج ولمعة ذهبية خفيفة
class BrandBackground: UIView {
    private let grad = CAGradientLayer()
    private let glow = CAGradientLayer()

    override init(frame: CGRect) {
        super.init(frame: frame)
        grad.colors = [Theme.greenLight.cgColor, Theme.green.cgColor, UIColor(red: 6 / 255, green: 32 / 255, blue: 28 / 255, alpha: 1).cgColor]
        grad.locations = [0, 0.55, 1]
        grad.startPoint = CGPoint(x: 0.5, y: 0)
        grad.endPoint = CGPoint(x: 0.5, y: 1)
        layer.addSublayer(grad)
        glow.type = .radial
        glow.colors = [Theme.gold.withAlphaComponent(0.22).cgColor, UIColor.clear.cgColor]
        glow.startPoint = CGPoint(x: 0.5, y: 0.5)
        glow.endPoint = CGPoint(x: 1, y: 1)
        layer.addSublayer(glow)
    }

    required init?(coder: NSCoder) { fatalError() }

    override func layoutSubviews() {
        super.layoutSubviews()
        grad.frame = bounds
        let s = max(bounds.width, bounds.height) * 0.9
        glow.frame = CGRect(x: bounds.midX - s / 2, y: bounds.midY - s / 2 - 60, width: s, height: s)
    }
}

private func label(_ text: String, _ size: CGFloat, _ weight: UIFont.Weight, _ color: UIColor) -> UILabel {
    let l = UILabel()
    l.text = text
    l.font = Theme.font(size, weight)
    l.textColor = color
    l.textAlignment = .center
    l.numberOfLines = 0
    l.adjustsFontForContentSizeCategory = false
    return l
}

private func goldButton(_ title: String) -> UIButton {
    let b = UIButton(type: .system)
    b.setTitle(title, for: .normal)
    b.titleLabel?.font = Theme.font(17, .bold)
    b.setTitleColor(UIColor(red: 27 / 255, green: 20 / 255, blue: 6 / 255, alpha: 1), for: .normal)
    b.backgroundColor = Theme.gold
    b.layer.cornerRadius = 14
    b.contentEdgeInsets = UIEdgeInsets(top: 13, left: 30, bottom: 13, right: 30)
    b.layer.shadowColor = UIColor.black.cgColor
    b.layer.shadowOpacity = 0.25
    b.layer.shadowRadius = 8
    b.layer.shadowOffset = CGSize(width: 0, height: 4)
    return b
}

/// شاشة البدء: الشعار يكبر ويلمع، الاسم والبسملة، ثم تختفي بنعومة أول ما يجهز النظام
final class SplashView: BrandBackground {
    private let logo = UIImageView(image: UIImage(named: "Logo"))
    private let stack = UIStackView()
    private let spinner = UIActivityIndicatorView(style: .medium)

    override init(frame: CGRect) {
        super.init(frame: frame)
        logo.contentMode = .scaleAspectFit
        logo.layer.shadowColor = UIColor.black.cgColor
        logo.layer.shadowOpacity = 0.35
        logo.layer.shadowRadius = 18
        logo.layer.shadowOffset = CGSize(width: 0, height: 10)
        let basmala = label("بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", 15, .medium, Theme.gold)
        let name = label("إعدادية سيناء للبنين", 28, .heavy, Theme.cream)
        let sub = label("المديرية العامة لتربية بغداد الرصافة الأولى", 14, .medium, Theme.cream.withAlphaComponent(0.75))
        spinner.color = Theme.gold
        spinner.startAnimating()
        stack.axis = .vertical
        stack.alignment = .center
        stack.spacing = 10
        [basmala, logo, name, sub, spinner].forEach { stack.addArrangedSubview($0) }
        stack.setCustomSpacing(18, after: basmala)
        stack.setCustomSpacing(22, after: logo)
        stack.setCustomSpacing(28, after: sub)
        stack.translatesAutoresizingMaskIntoConstraints = false
        addSubview(stack)
        NSLayoutConstraint.activate([
            logo.widthAnchor.constraint(equalToConstant: 190),
            logo.heightAnchor.constraint(equalToConstant: 190),
            stack.centerXAnchor.constraint(equalTo: centerXAnchor),
            stack.centerYAnchor.constraint(equalTo: centerYAnchor, constant: -20),
            stack.leadingAnchor.constraint(greaterThanOrEqualTo: leadingAnchor, constant: 24),
        ])
    }

    required init?(coder: NSCoder) { fatalError() }

    func animateIn() {
        logo.transform = CGAffineTransform(scaleX: 0.82, y: 0.82)
        stack.arrangedSubviews.forEach { if $0 !== logo { $0.alpha = 0 } }
        UIView.animate(withDuration: 0.9, delay: 0, usingSpringWithDamping: 0.6, initialSpringVelocity: 0.4, options: [], animations: {
            self.logo.transform = .identity
        })
        UIView.animate(withDuration: 0.6, delay: 0.25, options: [.curveEaseOut], animations: {
            self.stack.arrangedSubviews.forEach { $0.alpha = 1 }
        })
        let pulse = CABasicAnimation(keyPath: "shadowOpacity")
        pulse.fromValue = 0.2
        pulse.toValue = 0.55
        pulse.duration = 1.4
        pulse.autoreverses = true
        pulse.repeatCount = .infinity
        logo.layer.add(pulse, forKey: "pulse")
    }

    func animateOut() {
        UIView.animate(withDuration: 0.45, delay: 0, options: [.curveEaseIn], animations: {
            self.alpha = 0
            self.logo.transform = CGAffineTransform(scaleX: 1.12, y: 1.12)
        }) { _ in self.removeFromSuperview() }
    }
}

/// بدون إنترنت وأول فتح (ما محفوظ شي بعد)
final class OfflineView: BrandBackground {
    var onRetry: (() -> Void)?

    override init(frame: CGRect) {
        super.init(frame: frame)
        let icon = UIImageView(image: UIImage(systemName: "wifi.exclamationmark", withConfiguration: UIImage.SymbolConfiguration(pointSize: 54, weight: .semibold)))
        icon.tintColor = Theme.gold
        let t = label("لا يوجد اتصال بالإنترنت", 22, .bold, Theme.cream)
        let m = label("يحتاج التطبيق إلى الإنترنت في أول فتح فقط،\nوبعدها يعمل حتى بدون اتصال.", 15, .regular, Theme.cream.withAlphaComponent(0.8))
        let b = goldButton("إعادة المحاولة")
        b.addTarget(self, action: #selector(retry), for: .touchUpInside)
        let s = UIStackView(arrangedSubviews: [icon, t, m, b])
        s.axis = .vertical
        s.alignment = .center
        s.spacing = 14
        s.setCustomSpacing(26, after: m)
        s.translatesAutoresizingMaskIntoConstraints = false
        addSubview(s)
        NSLayoutConstraint.activate([
            s.centerXAnchor.constraint(equalTo: centerXAnchor),
            s.centerYAnchor.constraint(equalTo: centerYAnchor),
            s.leadingAnchor.constraint(greaterThanOrEqualTo: leadingAnchor, constant: 28),
        ])
    }

    required init?(coder: NSCoder) { fatalError() }

    @objc private func retry() {
        UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        onRetry?()
    }
}

/// قفل الحساب بـ Face ID / Touch ID / رمز الجهاز
final class LockView: UIView {
    var onUnlock: (() -> Void)?
    private var busy = false

    override init(frame: CGRect) {
        super.init(frame: frame)
        let bg = BrandBackground(frame: bounds)
        bg.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        addSubview(bg)
        let logo = UIImageView(image: UIImage(named: "Logo"))
        logo.contentMode = .scaleAspectFit
        let lockIcon = UIImageView(image: UIImage(systemName: AppLock.kind == "Face ID" ? "faceid" : (AppLock.kind == "Touch ID" ? "touchid" : "lock.fill"),
                                                  withConfiguration: UIImage.SymbolConfiguration(pointSize: 40, weight: .regular)))
        lockIcon.tintColor = Theme.gold
        let t = label("إعدادية سيناء للبنين", 24, .heavy, Theme.cream)
        let m = label("التطبيق مقفل لحماية حسابك", 15, .regular, Theme.cream.withAlphaComponent(0.8))
        let b = goldButton("فتح بـ \(AppLock.kind)")
        b.addTarget(self, action: #selector(tap), for: .touchUpInside)
        let s = UIStackView(arrangedSubviews: [logo, t, m, lockIcon, b])
        s.axis = .vertical
        s.alignment = .center
        s.spacing = 12
        s.setCustomSpacing(20, after: logo)
        s.setCustomSpacing(30, after: m)
        s.setCustomSpacing(20, after: lockIcon)
        s.translatesAutoresizingMaskIntoConstraints = false
        addSubview(s)
        NSLayoutConstraint.activate([
            logo.widthAnchor.constraint(equalToConstant: 140),
            logo.heightAnchor.constraint(equalToConstant: 140),
            s.centerXAnchor.constraint(equalTo: centerXAnchor),
            s.centerYAnchor.constraint(equalTo: centerYAnchor),
        ])
    }

    required init?(coder: NSCoder) { fatalError() }

    @objc private func tap() { tryUnlock() }

    func tryUnlock() {
        guard !busy, UIApplication.shared.applicationState == .active else { return }
        busy = true
        AppLock.auth { [weak self] ok in
            self?.busy = false
            if ok {
                UINotificationFeedbackGenerator().notificationOccurred(.success)
                self?.onUnlock?()
            }
        }
    }
}
