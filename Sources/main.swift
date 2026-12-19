import Cocoa
import JavaScriptCore
import Darwin

// The two launchers share layout, hit testing and metric parsers.
let app = NSApplication.shared
let width: CGFloat = 948, height: CGFloat = 608
func color(_ hex: String) -> NSColor {
    let v = Int(hex, radix:16) ?? 0
    return NSColor(calibratedRed: CGFloat(v >> 16)/255, green: CGFloat((v >> 8)&255)/255, blue: CGFloat(v&255)/255, alpha:1)
}
func number(_ value: Any) -> CGFloat { CGFloat((value as! NSNumber).doubleValue) }
func point(_ values: [Any]) -> NSPoint { NSPoint(x:number(values[0]),y:number(values[1])) }

final class Dashboard: NSView {
    var commands = [[Any]]()
    var click: ((CGFloat,CGFloat)->Void)?
    override var isFlipped: Bool { true }
    override var mouseDownCanMoveWindow: Bool { false }
    override func mouseDown(with event: NSEvent) {
        let p = convert(event.locationInWindow, from:nil)
        if p.y < 38 { window?.performDrag(with:event) } else { click?(p.x,p.y) }
    }
    override func draw(_ dirtyRect: NSRect) {
        for a in commands {
            switch a[0] as! String {
            case "box":
                let r = NSRect(x:number(a[1]),y:number(a[2]),width:number(a[3]),height:number(a[4]))
                color(a[6] as! String).setFill()
                NSBezierPath(roundedRect:r,xRadius:number(a[5]),yRadius:number(a[5])).fill()
            case "txt":
                let size = number(a[4])
                let font = (a[6] as? Bool == true) ? NSFont.boldSystemFont(ofSize:size) : NSFont.systemFont(ofSize:size)
                (a[3] as! NSString).draw(at:NSPoint(x:number(a[1]),y:number(a[2])),withAttributes:[.font:font,.foregroundColor:color(a[5] as! String)])
            default:
                let points = a[1] as! [[Any]], b = NSBezierPath()
                b.move(to:point(points[0]))
                for p in points.dropFirst() { b.line(to:point(p)) }
                let c = color(a[2] as! String)
                if (a[0] as! String) == "area" { c.setFill(); b.close(); b.fill() }
                else { c.setStroke(); b.lineWidth=number(a[3]); b.lineCapStyle = .round; b.lineJoinStyle = .round; b.stroke() }
            }
        }
    }
}

final class Controller: NSObject, NSApplicationDelegate {
    let js = JSContext()!
    let view = Dashboard(frame:NSRect(x:0,y:0,width:width,height:height))
    let window = NSWindow(contentRect:NSRect(x:0,y:0,width:width,height:height), styleMask:[.titled,.closable,.miniaturizable,.fullSizeContentView], backing:.buffered,defer:false)
    let status = NSStatusBar.system.statusItem(withLength:NSStatusItem.variableLength)
    var active = Set<String>()
    var timer: Timer?
    var next = Date.distantPast
    func set(_ key:String,_ value:Any) { js.setObject(value, forKeyedSubscript:key as NSString) }
    @discardableResult func eval(_ source:String) -> JSValue? { js.evaluateScript(source) }
    func setup() {
        js.exceptionHandler = { _, e in NSLog("Vanta JS %@", e?.toString() ?? "?") }
        for file in ["main","bridge"] {
            guard let url = Bundle.main.url(forResource:file,withExtension:"js"), let code = try? String(contentsOf:url,encoding:.utf8) else { fatalError(file) }
            js.evaluateScript(code,withSourceURL:url)
        }
        let info = ProcessInfo.processInfo
        set("total",Double(info.physicalMemory))
        let version = info.operatingSystemVersion
        set("os","\(version.majorVersion).\(version.minorVersion).\(version.patchVersion)")
        var n = 0
        sysctlbyname("hw.model",nil,&n,nil,0)
        if n>0 {
            var bytes = [CChar](repeating:0,count:n)
            if sysctlbyname("hw.model",&bytes,&n,nil,0)==0 { set("model",String(cString:bytes)) }
        }
    }
    func applicationDidFinishLaunching(_ notification:Notification) {
        setup()
        window.title="Vanta"; window.titleVisibility = .hidden
        window.titlebarAppearsTransparent=true; window.isReleasedWhenClosed=false
        window.contentView=view; window.center()
        view.click = { [weak self] x,y in self?.pressed(x,y) }
        status.button?.title="Vanta"
        let main = NSMenu(), item = NSMenuItem()
        main.addItem(item); item.submenu=menu(); app.mainMenu=main; status.menu=menu()
        show(); tick()
        timer=Timer.scheduledTimer(withTimeInterval:1,repeats:true) { [weak self] _ in self?.tick() }
    }
    func menu() -> NSMenu {
        let m=NSMenu()
        m.addItem(withTitle:"Открыть Vanta",action:#selector(show),keyEquivalent:"o").target=self
        m.addItem(withTitle:"Закрыть окно",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        m.addItem(withTitle:"Выйти из Vanta",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        return m
    }
    func applicationShouldHandleReopen(_ sender:NSApplication,hasVisibleWindows flag:Bool)->Bool { show(); return true }
    @objc func show() {
        app.activate(ignoringOtherApps:true); window.makeKeyAndOrderFront(nil)
        next = .distantPast; running(); render()
    }
    var tab:Int { Int(eval("tab")!.toInt32()) }
    func render() {
        if !window.isVisible { return }
        view.commands=eval("paint()")?.toArray() as? [[Any]] ?? []
        view.needsDisplay=true
    }
    func running() {
        let apps = NSWorkspace.shared.runningApplications.filter{$0.activationPolicy == .regular}.map{ [$0.localizedName ?? "App",String($0.processIdentifier)] }
        set("nativeApps",apps);eval("fillApps()")
    }
    func pressed(_ x:CGFloat,_ y:CGFloat) {
        set("mx",Double(x));set("my",Double(y))
        let action=eval("chooseHit(mx,my)")?.toString() ?? ""
        switch action {
        case "launch","scan":
            if action=="scan" && active.contains("du") {return}
            let p=NSOpenPanel()
            p.canChooseDirectories=action=="scan";p.canChooseFiles=action=="launch"
            if action=="launch" {p.allowedFileTypes=["app"];p.directoryURL=URL(fileURLWithPath:"/Applications")}
            if p.runModal() == .OK, let url=p.url {
                if action=="launch" { NSWorkspace.shared.open(url) } else {scan(url.path)}
            }
        case "settings": NSWorkspace.shared.open(URL(string:"x-apple.systempreferences:com.apple.preference.users")!)
        case "refresh": running(); next = .distantPast; tick()
        case "processes": processes()
        case "activate":
            if let pid=eval("selected")?.toInt32() { NSRunningApplication(processIdentifier:pid)?.activate(options:[.activateIgnoringOtherApps]) }
        case "finder":
            if let path=eval("selected")?.toString(){NSWorkspace.shared.activateFileViewerSelecting([URL(fileURLWithPath:path)])}
        default: break
        }
        render()
    }
    func job(_ id:String,_ command:String,_ args:[String]=[],done:@escaping(String,Int32)->Void) {
        guard active.insert(id).inserted else {return}
        DispatchQueue.global(qos:.utility).async {
            let p=Process(), pipe=Pipe()
            p.executableURL=URL(fileURLWithPath:"/bin/bash")
            p.arguments=["-c",command,"vanta"]+args
            var env=ProcessInfo.processInfo.environment;env["LC_ALL"]="C";p.environment=env
            p.standardOutput=pipe;p.standardError=FileHandle.nullDevice
            var result="",code:Int32=1
            do {
                try p.run()
                result=String(decoding:pipe.fileHandleForReading.readDataToEndOfFile(),as:UTF8.self)
                p.waitUntilExit();code=p.terminationStatus
            } catch { NSLog("%@",error.localizedDescription) }
            let output=result,exitCode=code
            DispatchQueue.main.async {
                self.active.remove(id);done(output,exitCode)
            }
        }
    }
    func tick() {
        guard Date()>=next else{return}
        next=Date().addingTimeInterval(window.isVisible ? (eval("speed")?.toDouble() ?? 3) : 10)
        job("cpu","/usr/sbin/iostat -d -C -w 1 -c 2 | /usr/bin/tail -1"){ s,_ in
            self.set("sampleText",s)
            self.status.button?.title="V  "+(self.eval("updateCPU(sampleText)")?.toString() ?? "—")
            if self.tab==0 {self.render()}
        }
        guard window.isVisible else{return}
        if tab==1 {processes()}
        guard tab==0 else{return}
        running()
        job("info","/usr/bin/vm_stat; echo @; /bin/df -k / | /usr/bin/tail -1; echo @; /usr/bin/pmset -g batt"){ s,_ in
            self.set("sampleText",s);self.set("seconds",ProcessInfo.processInfo.systemUptime)
            self.eval("updateInfo(sampleText,seconds)")
            if self.tab==0 {self.render()}
        }
    }
    func processes() {
        job("ps","/bin/ps -A -o %cpu=,rss=,comm= | /usr/bin/sort -nr | /usr/bin/head -60"){ s,_ in
            self.set("sampleText",s);self.eval("fillProcesses(sampleText)")
            if self.tab==1 {self.render()}
        }
    }
    func scan(_ path:String) {
        set("folder",path);eval("sizes=[];page=0;note='Сканирование… '+folder")
        job("du","/usr/bin/du -akx -d 1 \"$1\" | /usr/bin/sort -nr | /usr/bin/head -61; exit ${PIPESTATUS[0]}",[path]){ s,code in
            self.set("sampleText",s);self.set("partial",code != 0)
            self.eval("fillSizes(sampleText,partial)");self.render()
        }
    }
}
let controller=Controller()
if CommandLine.arguments.contains("--test") {
    controller.setup()
    guard let icon = Bundle.main.url(forResource:"AppIcon",withExtension:"icns"), let decoded=NSImage(contentsOf:icon), decoded.isValid, decoded.tiffRepresentation != nil else {fatalError("Icon decode failed")}
    for i in 0...4 {
        guard let a=controller.eval("tab=\(i);paint()")?.toArray(),a.count>10 else {fatalError("layout")}
    }
    guard controller.eval("parseCPU('20 10 70')===30")?.toBool()==true else {fatalError("CPU")}
    print("Vanta OK")
} else {
    app.setActivationPolicy(.regular)
    app.delegate=controller
    app.run()
}
