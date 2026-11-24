import UIKit
import PhotosUI
import VisionKit
import UniformTypeIdentifiers

/// مشاركة الملفات، واختيارها من الكاميرا/الصور/الملفات، ومسح المستندات بالكاميرا (قص وتصحيح تلقائي من آبل)
final class NativeFiles: NSObject, UIImagePickerControllerDelegate, UINavigationControllerDelegate,
    PHPickerViewControllerDelegate, UIDocumentPickerDelegate, VNDocumentCameraViewControllerDelegate {

    private weak var host: WebController?
    private var multi = false

    init(host: WebController) { self.host = host }

    // MARK: - مشاركة

    func share(name: String, dataURL: String) {
        guard let host = host, let comma = dataURL.firstIndex(of: ",") else { return }
        let meta = String(dataURL[dataURL.index(dataURL.startIndex, offsetBy: min(5, dataURL.count))..<comma])
        let mime = meta.components(separatedBy: ";").first ?? ""
        let isB64 = meta.contains("base64")
        let payload = String(dataURL[dataURL.index(after: comma)...])
        var data: Data?
        if isB64 { data = Data(base64Encoded: payload, options: .ignoreUnknownCharacters) }
        else { data = payload.removingPercentEncoding?.data(using: .utf8) }
        guard let bytes = data else { return }
        var fname = name.replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: ":", with: "_")
        if fname.isEmpty { fname = "file" }
        if !fname.contains(".") {
            if mime.contains("pdf") { fname += ".pdf" }
            else if mime.contains("sheet") || mime.contains("excel") { fname += ".xlsx" }
            else if mime.contains("word") { fname += ".docx" }
            else if mime.contains("png") { fname += ".png" }
            else if mime.contains("jpeg") { fname += ".jpg" }
            else if mime.contains("html") { fname += ".html" }
        }
        let dir = FileManager.default.temporaryDirectory.appendingPathComponent("shared", isDirectory: true)
        try? FileManager.default.removeItem(at: dir)
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let url = dir.appendingPathComponent(fname)
        do { try bytes.write(to: url, options: .atomic) } catch { return }
        let vc = UIActivityViewController(activityItems: [url], applicationActivities: nil)
        vc.popoverPresentationController?.sourceView = host.view
        vc.popoverPresentationController?.sourceRect = CGRect(x: host.view.bounds.midX, y: host.view.bounds.maxY - 40, width: 1, height: 1)
        host.top().present(vc, animated: true)
    }

    // MARK: - اختيار الملفات

    func pick(multi: Bool, accept: String, capture: Bool) {
        guard let host = host else { return }
        self.multi = multi
        let a = accept.lowercased()
        let images = a.isEmpty || a.contains("image") || a.contains("*")
        let docs = a.isEmpty || a.contains("pdf") || a.contains("*") || a.contains("application") || a.contains(".")
        let camera = UIImagePickerController.isSourceTypeAvailable(.camera)

        if capture && images && camera { openCamera(); return }

        let sheet = UIAlertController(title: nil, message: nil, preferredStyle: .actionSheet)
        if images && camera && VNDocumentCameraViewController.isSupported {
            sheet.addAction(UIAlertAction(title: "مسح مستند بالكاميرا", style: .default) { [weak self] _ in self?.openScanner() })
        }
        if images && camera {
            sheet.addAction(UIAlertAction(title: "التقاط صورة", style: .default) { [weak self] _ in self?.openCamera() })
        }
        if images {
            sheet.addAction(UIAlertAction(title: "مكتبة الصور", style: .default) { [weak self] _ in self?.openPhotos() })
        }
        if docs || !images {
            sheet.addAction(UIAlertAction(title: "الملفات", style: .default) { [weak self] _ in self?.openDocs(accept: a) })
        }
        sheet.addAction(UIAlertAction(title: "إلغاء", style: .cancel) { [weak self] _ in self?.deliver([]) })
        sheet.popoverPresentationController?.sourceView = host.view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: host.view.bounds.midX, y: host.view.bounds.midY, width: 1, height: 1)
        host.top().present(sheet, animated: true)
    }

    private func openScanner() {
        let vc = VNDocumentCameraViewController()
        vc.delegate = self
        host?.top().present(vc, animated: true)
    }

    private func openCamera() {
        let vc = UIImagePickerController()
        vc.sourceType = .camera
        vc.delegate = self
        host?.top().present(vc, animated: true)
    }

    private func openPhotos() {
        var c = PHPickerConfiguration()
        c.filter = .images
        c.selectionLimit = multi ? 0 : 1
        let vc = PHPickerViewController(configuration: c)
        vc.delegate = self
        host?.top().present(vc, animated: true)
    }

    private func openDocs(accept: String) {
        var types: [UTType] = []
        for part in accept.split(separator: ",").map({ $0.trimmingCharacters(in: .whitespaces) }) where !part.isEmpty {
            if part.hasPrefix(".") { if let t = UTType(filenameExtension: String(part.dropFirst())) { types.append(t) } }
            else if part.hasSuffix("/*") {
                let k = part.replacingOccurrences(of: "/*", with: "")
                if k == "image" { types.append(.image) } else if k == "video" { types.append(.movie) } else if k == "audio" { types.append(.audio) }
            } else if let t = UTType(mimeType: part) { types.append(t) }
        }
        if types.isEmpty { types = [.item] }
        let vc = UIDocumentPickerViewController(forOpeningContentTypes: types, asCopy: true)
        vc.allowsMultipleSelection = multi
        vc.delegate = self
        host?.top().present(vc, animated: true)
    }

    // MARK: - النتائج ← الصفحة

    private func deliver(_ items: [(String, String, Data)]) {
        let list: [[String: String]] = items.map { ["name": $0.0, "type": $0.1, "b64": $0.2.base64EncodedString()] }
        guard let json = try? JSONSerialization.data(withJSONObject: list), let s = String(data: json, encoding: .utf8) else { return }
        host?.web.evaluateJavaScript("window.__sinaiFiles&&window.__sinaiFiles(\(s))", completionHandler: nil)
    }

    private func jpeg(_ img: UIImage, _ name: String) -> (String, String, Data)? {
        guard let d = img.jpegData(compressionQuality: 0.9) else { return nil }
        return (name, "image/jpeg", d)
    }

    private func stamp() -> String {
        let f = DateFormatter()
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyyMMdd-HHmmss"
        return f.string(from: Date())
    }

    func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFinishWith scan: VNDocumentCameraScan) {
        var out: [(String, String, Data)] = []
        let n = multi ? scan.pageCount : min(1, scan.pageCount)
        let st = stamp()
        for i in 0..<n { if let j = jpeg(scan.imageOfPage(at: i), "scan-\(st)-\(i + 1).jpg") { out.append(j) } }
        controller.dismiss(animated: true) { [weak self] in self?.deliver(out) }
    }

    func documentCameraViewControllerDidCancel(_ controller: VNDocumentCameraViewController) {
        controller.dismiss(animated: true) { [weak self] in self?.deliver([]) }
    }

    func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFailWithError error: Error) {
        controller.dismiss(animated: true) { [weak self] in self?.deliver([]) }
    }

    func imagePickerController(_ picker: UIImagePickerController, didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]) {
        let img = info[.originalImage] as? UIImage
        let st = stamp()
        picker.dismiss(animated: true) { [weak self] in
            guard let self = self else { return }
            if let i = img, let j = self.jpeg(i.fixedOrientation(), "photo-\(st).jpg") { self.deliver([j]) } else { self.deliver([]) }
        }
    }

    func imagePickerControllerDidCancel(_ picker: UIImagePickerController) {
        picker.dismiss(animated: true) { [weak self] in self?.deliver([]) }
    }

    func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        picker.dismiss(animated: true)
        if results.isEmpty { deliver([]); return }
        let g = DispatchGroup()
        var out = [(Int, (String, String, Data))]()
        let lock = NSLock()
        let st = stamp()
        for (i, r) in results.enumerated() {
            let p = r.itemProvider
            guard p.canLoadObject(ofClass: UIImage.self) else { continue }
            g.enter()
            p.loadObject(ofClass: UIImage.self) { [weak self] obj, _ in
                defer { g.leave() }
                guard let self = self, let img = obj as? UIImage, let j = self.jpeg(img.fixedOrientation(), "image-\(st)-\(i + 1).jpg") else { return }
                lock.lock(); out.append((i, j)); lock.unlock()
            }
        }
        g.notify(queue: .main) { [weak self] in self?.deliver(out.sorted { $0.0 < $1.0 }.map { $0.1 }) }
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        var out: [(String, String, Data)] = []
        for u in urls {
            let acc = u.startAccessingSecurityScopedResource()
            defer { if acc { u.stopAccessingSecurityScopedResource() } }
            guard let d = try? Data(contentsOf: u) else { continue }
            let mime = UTType(filenameExtension: u.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
            out.append((u.lastPathComponent, mime, d))
        }
        deliver(out)
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { deliver([]) }
}

extension UIImage {
    func fixedOrientation() -> UIImage {
        if imageOrientation == .up { return self }
        let f = UIGraphicsImageRendererFormat.default()
        f.scale = scale
        return UIGraphicsImageRenderer(size: size, format: f).image { _ in draw(in: CGRect(origin: .zero, size: size)) }
    }
}
