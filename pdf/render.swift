// Genera los CV en PDF (A4) a partir de pdf/cv-es.html y pdf/cv-en.html
// usando el WebKit de macOS. Uso, desde la raíz del repo:
//   swift pdf/render.swift
import Cocoa
import WebKit

let repo = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
var jobs: [(String, String)] = [
  ("pdf/cv-es.html", "Leonardo-Diaz-CV.pdf"),
  ("pdf/cv-en.html", "Leonardo-Diaz-Resume.pdf"),
]

let paper = NSSize(width: 595.28, height: 841.89)
let margin: (top: CGFloat, side: CGFloat) = (42, 48)

final class Renderer: NSObject, WKNavigationDelegate {
  let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 600, height: 800),
                        styleMask: [.borderless], backing: .buffered, defer: false)
  let web = WKWebView(frame: NSRect(x: 0, y: 0, width: 600, height: 800))
  var out = URL(fileURLWithPath: "/")

  override init() {
    super.init()
    web.navigationDelegate = self
    window.contentView = web
  }

  func next() {
    guard !jobs.isEmpty else { exit(0) }
    let (src, dst) = jobs.removeFirst()
    out = repo.appendingPathComponent(dst)
    web.loadFileURL(repo.appendingPathComponent(src), allowingReadAccessTo: repo)
  }

  func webView(_ w: WKWebView, didFinish _: WKNavigation!) {
    // Espera a que carguen las fuentes
    w.evaluateJavaScript("document.fonts.ready.then(() => true)") { _, _ in
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { self.print() }
    }
  }

  func print() {
    let info = NSPrintInfo()
    info.paperSize = paper
    info.topMargin = margin.top; info.bottomMargin = margin.top
    info.leftMargin = margin.side; info.rightMargin = margin.side
    info.horizontalPagination = .fit
    info.verticalPagination = .automatic
    info.isHorizontallyCentered = false
    info.isVerticallyCentered = false
    info.jobDisposition = .save
    info.dictionary()[NSPrintInfo.AttributeKey.jobSavingURL] = out
    let op = web.printOperation(with: info)
    op.showsPrintPanel = false
    op.showsProgressPanel = false
    op.view?.frame = web.bounds
    op.runModal(for: window, delegate: self,
                didRun: #selector(printOperationDidRun(_:success:contextInfo:)), contextInfo: nil)
  }

  @objc func printOperationDidRun(_ op: NSPrintOperation, success: Bool, contextInfo: UnsafeMutableRawPointer?) {
    FileHandle.standardError.write("\(success ? "ok" : "ERROR") \(out.lastPathComponent)\n".data(using: .utf8)!)
    if !success { exit(1) }
    next()
  }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let r = Renderer()
DispatchQueue.main.async { r.next() }
app.run()
