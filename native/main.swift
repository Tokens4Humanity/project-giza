import AppKit
import UniformTypeIdentifiers
import SceneKit

let root = Bundle.main.bundleURL.deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
let recordings = root.appendingPathComponent(".local/recordings")
let testCamp=CommandLine.arguments.contains("--camp-smoke")
let testUp=CommandLine.arguments.contains("--up-smoke")
let smoke = testUp || testCamp || CommandLine.arguments.contains("--smoke")
struct Part: Decodable { let kind:String; let p,d,q:[Double] }
struct Frame: Decodable {
    var build:Construction?
    var squads:[Squad]?,stores:Stores?,foreman:Bool?
    let team,phase:String; var time,work:Double; let trial,version:Int; let done:Bool
    var load,q,water,road:[Double]; var carriers:[[Double]]; let stock:[Part]
    var valid:Bool { version == 1 && load.count==3 && q.count==4 && carriers.count<=48 && road.count<=179 && (team=="F" ? water.count==6 : team=="H" || (team=="UP" && build?.valid==true) || (team=="RTS" && squads?.count==6 && stores != nil)) && carriers.allSatisfy{$0.count==3} && stock.count<440 && stock.allSatisfy{$0.p.count==3 && $0.d.count==3 && $0.q.count==4} }
}
func color(_ x:Int)->NSColor { NSColor(srgbRed:CGFloat(x>>16)/255,green:CGFloat((x>>8)&255)/255,blue:CGFloat(x&255)/255,alpha:1) }
func v(_ x:Double,_ y:Double,_ z:Double)->SCNVector3{SCNVector3(x,y,z)}
func point(_ a:[Double])->SCNVector3{v(a[0],a[1]+73.3,a[2])}
func orient(_ n:SCNNode,_ q:[Double]){n.orientation=SCNQuaternion(q[0],q[1],q[2],q[3])}
final class Site: SCNView {
    var bridges=[SCNNode](),gangs=[SCNNode](),bundles=[SCNNode](),stage=SCNNode(),catalog=[Bay]()
    var camera=SCNNode(),stone=SCNNode(),level=SCNNode(),items=[SCNNode](),people=[SCNNode](),jars=[SCNNode](),road=[SCNNode]()
    var groups=[SCNNode](),rings=[SCNNode](),loads=[SCNNode](),destinations=[SCNNode](),lines=[SCNNode](),timber=[SCNNode](),earth=[SCNNode]()
    var zoom=1.0,panX = -75.0,panZ=57.5
    override func scrollWheel(with event:NSEvent){
        if team=="RTS" && mode==6 {
            if let (x,z)=groundPoint(event){
                let last=zoom;zoom=max(0.22,min(1.5,zoom*exp(-event.scrollingDeltaY*0.013)))
                panX=min(-59,max(-91,x+(panX-x)*zoom/last));panZ=min(75,max(40,z+(panZ-z)*zoom/last))
                camera.position=v(panX-2,35*zoom,panZ+25.5*zoom);camera.look(at:v(panX,0,panZ))
            }
        }else{super.scrollWheel(with:event)}
    }
    var chosen=1,selectCrew:((Int)->Void)?,sendOrder:((Double,Double,Bool)->Void)?
    override func mouseDown(with e:NSEvent){if !commandClick(e){super.mouseDown(with:e)}}
    override func rightMouseDown(with e:NSEvent){if !commandClick(e){super.rightMouseDown(with:e)}}
    var mode=0,team="",lastTrial=0
    @discardableResult func box(_ parent:SCNNode,_ pos:SCNVector3,_ size:SCNVector3,_ c:Int)->SCNNode{
        let shape=SCNBox(width:size.x,height:size.y,length:size.z,chamferRadius:0)
        shape.firstMaterial!.diffuse.contents=color(c)
        let n=SCNNode(geometry:shape);parent.addChildNode(n);n.position=pos;return n
    }
    func build(_ id:String){
        team=id;people=[];jars=[];road=[];items=[];lastTrial=0
        let s=SCNScene(), base=s.rootNode;scene=s;s.background.contents=color(0xb6d8dc)
        camera=SCNNode();camera.camera=SCNCamera();camera.camera!.zFar=2200;camera.camera!.zNear=0.05;camera.camera!.fieldOfView=49
        base.addChildNode(camera);pointOfView=camera;allowsCameraControl=true
        for type in [SCNLight.LightType.ambient,.directional]{let n=SCNNode();n.light=SCNLight();n.light!.type=type;n.light!.intensity=type == .ambient ? 510:850;n.eulerAngles=v(-1.1,-0.8,0);base.addChildNode(n)}
        box(base,v(0,-1,0),v(1700,2,1700),0xdbb680)
        for i in 0..<100 {let w=115.15+Double(i)*1.1515;box(base,v(57.575,(99.5-Double(i))*0.733,57.575),v(w,0.733,w),i%2==0 ? 0xeac994:0xddba85)}
        box(base,v(72,73.675,57.575),v(84,0.75,113),0xcfaa75)
        stone=box(base,v(0,0,0),v(1.3,0.9,1.1),0xff9f23)
        box(base,v(5,73.312,57.575),v(2.1,0.024,1.9),0x15967e)
        if id=="RTS"{buildCamp(base)}
        if id=="UP"{startAscent(base)}
        if id != "F" {return}
        let L=hypot(439.8,73.3)
        for i in 0..<179 {
            let t=(Double(i)+0.5)/179,h=73.3*t,x=439.8*(t-1)
            box(base,v(x,h/2-0.17,65.575),v(439.8/179,h,3),0xb18358)
            let n=box(base,v(x,h-0.07,65.575),v(L/179+0.005,0.14,3),0xc69b67);n.eulerAngles.z=atan(1.0/6);road.append(n)
        }
        for i in 0..<22 {
            let d=Double(i),x = -442.45+d*0.26
            box(base,v(x,0.014,63.45),v(0.24,0.026,2.0),i%2==0 ? 0xbb905b:0xc89e6c)
        }
        let tank=SCNNode();tank.position=v(-439.8,0,61.575);base.addChildNode(tank)
        box(tank,v(0,0.06,0),v(4.3,0.12,1.3),0x574332)
        for d in [-1.0,1.0]{box(tank,v(0,0.69,d*0.565),v(4.26,1.14,0.13),0x96512e);box(tank,v(2.065*d,0.69,0),v(0.13,1.14,1),0x80462a)}
        for x in [-2.1,-1,0,1,2.1] {for z in [-0.65,0.65]{box(tank,v(x,0.67,z),v(0.1,1.31,0.1),0x613d2b)}}
        for z in [-0.565,0.565] {box(tank,v(0,1.26,z),v(4.38,0.075,0.15),0xc58c58)}
        level=box(tank,v(0,0.62,0),v(4,1,1),0x167ead)
        for _ in 0..<48 {
            let n=SCNNode();base.addChildNode(n);people.append(n)
            box(n,v(0,1.13,0),v(0.36,0.72,0.41),0xf7e7b9);box(n,v(0,1.65,0),v(0.3,0.3,0.3),0x814631)
            for d in [-0.11,0.11]{box(n,v(0,0.4,d),v(0.15,0.8,0.14),0x965638)}
            for side in [-1.0,1.0]{let arm=box(n,v(0,1.2,side*0.28),v(0.13,0.5,0.12),0x965638);arm.eulerAngles.z=0.4}
            let jar=SCNCylinder(radius:0.126,height:0.29);jar.firstMaterial!.diffuse.contents=color(0xbd552b);let j=SCNNode(geometry:jar);j.position=v(0.16,1.22,-0.36);n.addChildNode(j);jars.append(j)
        }
    }
    func drawFrame(_ f:Frame){
        SCNTransaction.begin();SCNTransaction.animationDuration=0;defer{SCNTransaction.commit()}
        if team != f.team {build(f.team)}
        stone.position=point(f.load);orient(stone,f.q)
        if team=="F" {
            let h=f.water[0]/4000;level.isHidden=h<0.00001;level.scale.y=h;level.position.y=0.12+h/2
            for (i,u) in f.carriers.enumerated(){let t=u[0];people[i].isHidden=t<0;jars[i].isHidden=u[1]<0.001
                people[i].position=v(439.8*(t-1),73.3*t,62.375+u[2]*(u[1]>0 ? 2.41:3.99))}
            for (i,d) in f.road.enumerated(){road[i].geometry?.firstMaterial?.diffuse.contents=color(d<0.001 ? 0xc69b67:d<1.01 ? 0x966f50:0x604833)}
        } else {
            if lastTrial != f.trial || items.count != f.stock.count {items.forEach{$0.removeFromParentNode()};items=[];lastTrial=f.trial
                for t in f.stock {let n=SCNNode();scene!.rootNode.addChildNode(n);items.append(n)
                    if t.kind=="water" {box(n,v(0,0,0),v(t.d[0],t.d[1],t.d[2]),0x1d90b6)}else if t.kind=="ramp" {n.geometry=slope(t)}else if t.kind=="roller" {let r=SCNCylinder(radius:t.d[0]/2,height:t.d[2]);r.firstMaterial!.diffuse.contents=color(0x71452b);let a=SCNNode(geometry:r);a.eulerAngles.x = .pi/2;n.addChildNode(a)}else{box(n,v(0,0,0),v(t.d[0],t.d[1],t.d[2]),t.kind=="stone" ? 0x756a58:t.kind=="fill" ? 0xb07c4f:0x98512b)}
                }
            }
            for (i,t) in f.stock.enumerated(){items[i].position=point(t.p);orient(items[i],t.q)}
        }
        allowsCameraControl = mode==4
        if team=="RTS"{updateCamp(f)}
        let pos=stone.position
        let mode = self.mode==5 ? (f.phase.hasPrefix("Jar dispatch") ? 1:0):self.mode
        if mode==0 {camera.position=v(pos.x-4,pos.y+3.8,pos.z-6);camera.look(at:pos)}
        if mode==1 {camera.position=v(-445,5.8,55.8);camera.look(at:v(-439.8,0.6,63))}
        if mode==2 {camera.position=v(-210,290,-475);camera.look(at:v(-155,24,57))}
        if mode==3 {camera.position=v(-10,81,47);camera.look(at:v(5,73,57))}
        if let b=f.build {drawAscent(f,b)}
    }
}

final class Field:NSObject,NSApplicationDelegate {
    var window:NSWindow!,site=Site(frame:.zero),title=NSTextField(labelWithString:"GIZA  /  FIELD LAB"),info=NSTextField(labelWithString:""),detail=NSTextField(labelWithString:""),state=NSTextField(labelWithString:"Starting engine…")
    var timeline:Timeline?,lastTick=0.0,firstLine=Data()
    let duration=NSPopUpButton()
    let gradient=NSPopUpButton(),budget=NSPopUpButton()
    var climbBar:NSStackView!
    let crew=NSPopUpButton(),turn=NSPopUpButton(),count=NSPopUpButton(),action=NSSegmentedControl(labels:labels,trackingMode:.selectOne,target:nil,action:nil)
    var orders=[[String:Any]](),paletteBar:NSStackView!
    let team=NSPopUpButton(),speed=NSPopUpButton(),camera=NSPopUpButton(),play=NSButton(),slider=NSSlider()
    let engine=Process(),input=Pipe(),output=Pipe()
    var pending=false,live=false,playing=false,frames=[Frame](),cursor=0,writer:FileHandle?,replayTime=0.0,runURL:URL?
    func button(_ text:String,_ action:Selector)->NSButton {NSButton(title:text,target:self,action:action)}
    func applicationDidFinishLaunching(_ note:Notification){
        window=NSWindow(contentRect:NSRect(x:0,y:0,width:1140,height:740),styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        window.title="Project GIZA   ·   Ground to terrace";window.minSize=NSSize(width:1100,height:600);window.center();window.appearance=NSAppearance(named:.darkAqua)
        window.backgroundColor=color(0x102027)
        let rootView=window.contentView!
        team.addItems(withTitles:["F  ·  4,000 L / near first","F  ·  4,000 L / far first","F  ·  2,000 L / shortage","F  ·  dry control","H  ·  First Principles","RTS  ·  Command camp","UP  ·  Build to 73.3 m"])
        if !smoke || testUp{team.selectItem(at:6)}else if testCamp{team.selectItem(at:5)}
        camera.addItems(withTitles:["Follow stone","Cistern","Overview","Landing","Free orbit","Auto director","Command map","Build front","Walk with crew"]);camera.target=self;camera.action=#selector(changeCamera)
        speed.addItems(withTitles:["1×","5×","30×","120×","240×","3,000×","36,000×"]);speed.selectItem(at:3)
        duration.addItems(withTitles:["15 s","30 s","60 s","120 s"]);duration.selectItem(at:1);duration.isHidden=true
        play.title="Run";play.bezelStyle = .rounded;play.target=self;play.action=#selector(toggle)
        slider.minValue=0;slider.maxValue=1;slider.isContinuous=true;slider.target=self;slider.action=#selector(scrub)
        title.font = .systemFont(ofSize:20,weight:.semibold);title.textColor=color(0xffcc84)
        info.font = .monospacedDigitSystemFont(ofSize:16,weight:.medium);info.textColor=color(0xb6eddc);detail.font = .monospacedDigitSystemFont(ofSize:14,weight:.regular)
        for field in [info,detail,state]{field.lineBreakMode = .byTruncatingTail;field.setContentCompressionResistancePriority(.defaultLow,for:.horizontal)}
        let header=NSStackView(views:[title,NSView(),team,button("New trial",#selector(start)),button("Watch ascent",#selector(latestAscent)),button("Open replay…",#selector(loadFile)),button("Recordings",#selector(showFolder))]);header.spacing=12
        let tools=NSStackView(views:[play,button("Order…",#selector(order)),button("Rewind",#selector(rewind)),speed,duration,camera,slider]);tools.spacing=12
        paletteBar=commands();climbBar=ascentControls()
        let all=NSStackView(views:[header,info,site,paletteBar,climbBar,tools,detail,state]);all.orientation = .vertical;all.spacing=13;all.alignment = .leading;all.translatesAutoresizingMaskIntoConstraints=false;rootView.addSubview(all)
        for a in all.arrangedSubviews {a.widthAnchor.constraint(equalTo:all.widthAnchor).isActive=true}
        NSLayoutConstraint.activate([all.leadingAnchor.constraint(equalTo:rootView.leadingAnchor,constant:20),all.trailingAnchor.constraint(equalTo:rootView.trailingAnchor,constant:-20),all.topAnchor.constraint(equalTo:rootView.topAnchor,constant:18),all.bottomAnchor.constraint(equalTo:rootView.bottomAnchor,constant:-18),site.heightAnchor.constraint(greaterThanOrEqualToConstant:320)])
        if CommandLine.arguments.contains("--film"){
            latestAscent();playing=false
            DispatchQueue.main.async { [self] in
                do { try film(recordings.appendingPathComponent("GIZA-Ascent-\(UUID().uuidString.prefix(6)).mp4"));NSApp.terminate(nil) }
                catch { print(error);exit(1) }
            };return
        }
        window.makeKeyAndOrderFront(nil);if !smoke {NSApp.activate(ignoringOtherApps:true)}
        do {
            try FileManager.default.createDirectory(at:recordings,withIntermediateDirectories:true)
            let node=try String(contentsOf:Bundle.main.url(forResource:"node-path",withExtension:nil)!,encoding:.utf8).trimmingCharacters(in:.whitespacesAndNewlines)
            engine.executableURL=URL(fileURLWithPath:node);engine.arguments=[root.appendingPathComponent("native/engine.mjs").path];engine.currentDirectoryURL=root;engine.standardInput=input;engine.standardOutput=output
            try engine.run()
            DispatchQueue.global(qos:.userInitiated).async { [self] in
                var buffer=Data()
                while true {let chunk=output.fileHandleForReading.availableData;if chunk.isEmpty {break};buffer.append(chunk)
                    while let i=buffer.firstIndex(of:10){let data=Data(buffer[..<i]);buffer.removeSubrange(...i);DispatchQueue.main.async {self.receive(data)}}
                }
                DispatchQueue.main.async {self.fail("Simulation process ended. Replays are still available.")}
            }
            if CommandLine.arguments.contains("--latest"){latestAscent()}else{start()};Timer.scheduledTimer(withTimeInterval:1/30,repeats:true){[weak self] _ in self?.tick()}
        }catch{fail(error.localizedDescription)}
    }
    func fail(_ text:String){playing=false;pending=false;state.stringValue=text;if smoke{print(text);exit(1)}}
    func send(_ m:[String:Any]){do{guard engine.isRunning else{return fail("Engine unavailable")};pending=true;var data=try JSONSerialization.data(withJSONObject:m);data.append(10);try input.fileHandleForWriting.write(contentsOf:data)}catch{fail(error.localizedDescription)}}
    @objc func start(){
        playing=false;guard !pending else{DispatchQueue.main.asyncAfter(deadline:.now()+0.08){self.start()};return};let i=team.indexOfSelectedItem;timeline=nil;speed.isHidden=false;duration.isHidden=true;firstLine=Data();playing=false;live=true;frames=[];cursor=0;site.team="";play.title="Run";slider.doubleValue=0
        let id=i==6 ? "UP":i==5 ? "RTS":i==4 ? "H":"F"
        orders=[];paletteBar.isHidden=i != 5;climbBar.isHidden=i != 6;site.catalog=[];speed.selectItem(at:i==6 ? 6:i==5 ? 1:i==4 ? 1:3)
        site.panX = -72;site.panZ=57.5;site.zoom=0.69;camera.selectItem(at:i==5 ? 6:i==4 ? 0:5);site.mode=camera.indexOfSelectedItem
        do{try writer?.close();let url=recordings.appendingPathComponent("GIZA-\(id)-\(UUID().uuidString).jsonl");runURL=url;writer=nil}catch{return fail(error.localizedDescription)}
        send(["op":"start","team":id,"timber":[1100,150,2000][budget.indexOfSelectedItem],"grade":[0.12,0.115,0.15][gradient.indexOfSelectedItem],"liters":[4000,4000,2000,0,0,0,0][i],"policy":i==1 ? "far":"near","seed":73])
    }
    func receive(_ data:Data){pending=false
        defer{flushOrders()}
        if let e=try? JSONDecoder().decode([String:String].self,from:data),let text=e["error"]{playing=false;play.title="Run";fail(text);return}
        guard let f=try? JSONDecoder().decode(Frame.self,from:data),f.valid else{return fail(String(decoding:data.prefix(180),as:UTF8.self))}
        if let b=f.build {
            guard b.count==site.catalog.count+b.add.count else{return fail("Missing frame geometry")}
            site.catalog.append(contentsOf:b.add)
            if b.waiting {playing=false;play.title="Run"}
            if b.mode=="haul" && frames.last?.build?.mode != "haul" && speed.indexOfSelectedItem>4{speed.selectItem(at:3)}
        }
        // Store regular samples plus every event, without keeping 30 fps of idle frames.
        if let prior=frames.last, !f.done, f.phase==prior.phase, f.time-prior.time<(f.team=="F" ? 0.5:0.1),data.range(of:Data("\"events\":[]".utf8)) != nil {
            site.drawFrame(f);return
        }
        do{var line=data;line.append(10)
            if writer==nil,let url=runURL {firstLine.append(line);if f.time>0 {try firstLine.write(to:url);firstLine=Data();writer=try FileHandle(forWritingTo:url);try writer?.seekToEnd()}}
            else {try writer?.write(contentsOf:line)}
        }catch{return fail(error.localizedDescription)}
        frames.append(f);cursor=frames.count-1;slider.maxValue=Double(max(1,cursor));show()
        if f.done {playing=false;play.title="Replay";try? writer?.close();writer=nil}
        if testUp && f.time==0 && f.phase.hasPrefix("Bare"){queue(["op":"survey"]);return}
        if testUp && !f.done {
            if f.build?.waiting==true {fail("Stopped before delivery");return}
            send(["op":"step","ticks":f.build?.mode=="haul" ? 7200:360000]);return
        }
        if testCamp && f.time==0 && f.phase.hasPrefix("Ready"){queue(["op":"foreman"]);return}
        if smoke {if f.time<(testCamp ? 53:735) && !f.done {send(["op":"step","ticks":testCamp ? 120:3600])}else{
            DispatchQueue.main.asyncAfter(deadline:.now()+0.3){[self] in
                if let data=site.snapshot().tiffRepresentation,let png=NSBitmapImageRep(data:data)?.representation(using:.png,properties:[:]){try? png.write(to:recordings.appendingPathComponent(testUp ? "ascent.png":testCamp ? "camp.png":"smoke.png"))}
                print("Recorded",frames.count,"frames",f.phase,f.water);try? writer?.close();writer=nil
                let count=frames.count;readReplay(runURL!);guard frames.count==count && !live else{exit(1)};if testUp {
                    renderTime(0.25);guard site.bridges.count>0 && site.bridges.count<site.catalog.count else {exit(1)}
                    renderTime(0.75);guard site.stone.position.y>1 && site.stone.position.y<73.3 else{exit(1)}
                    print("Timelapse quarter, three-quarters, final and rewind checks")
                    site.mode=2;renderTime(1)
                    guard site.bridges.count==frames.last!.build!.count && frames.last!.phase=="At target · settled" else {exit(1)}
                    if let data=site.snapshot().tiffRepresentation,let png=NSBitmapImageRep(data:data)?.representation(using:.png,properties:[:]){try? png.write(to:recordings.appendingPathComponent("ascent-map.png"))}
                    rewind();guard site.bridges.isEmpty else {exit(1)}
                }
                print("Replay OK");NSApp.terminate(nil)
            }
        }}
    }
    var rate:Int{let n=[1,5,30,120,240,3000,36000][speed.indexOfSelectedItem];return frames.indices.contains(cursor) && frames[cursor].team=="UP" && frames[cursor].build?.mode != "haul" ? n:min(n,240)}
    func tick(){guard playing && !pending && !frames.isEmpty else{return}
        if timeline != nil {playbackTick();return}
        if cursor < frames.count-1 {replayTime+=Double(rate)/30;while cursor+1<frames.count && frames[cursor+1].time<=replayTime {cursor+=1};show();return}
        if live && !frames[cursor].done {send(["op":"step","ticks":rate*4])}else{playing=false;play.title="Replay"}
    }
    func show(_ visual:Frame?=nil){guard !frames.isEmpty else{return};let f=visual ?? frames[cursor];if timeline==nil{slider.integerValue=cursor};site.drawFrame(f)
        paletteBar.isHidden=timeline != nil || f.team != "RTS";climbBar.isHidden=timeline != nil || f.team != "UP"
        let replay = !live || cursor<frames.count-1
        info.stringValue="\(replay ? "REPLAY" : f.done ? "FINISHED" : "LIVE")   /   \(f.team) · \(f.trial)    \(Int(f.time)) s    ↑ \(String(format:"%.2f",f.load[1]+72.85)) / 73.30 m    \(f.phase)"
        detail.stringValue=f.team=="F" ? String(format:"Tank %.1f L     Carried %.1f L     Applied %.1f L     Lost %.1f L     Trips %.0f     Total %.0f L",arguments:f.water):"Local search    ·    \(f.stock.count) loose parts    ·    \(Int(f.work)) J    ·    failed trials remain in the timeline"
        state.stringValue="\(replay ? "Playing recorded poses" : "Local recording")  ·  \(runURL?.lastPathComponent ?? "")  ·  \(f.team=="F" ? "Guided haul + jar agents" : "Bullet physics")"
        if let b=f.build {
            detail.stringValue=String(format:"Deck %.2f m   ·   %d sections   ·   %.1f / %.0f m³ timber   ·   %d loads   ·   Crew reached %.2f m",b.tip[1],b.count,b.used,b.timber,b.massTrips,b.highest)
            state.stringValue=replay ? "Replay · completed spans are restored from the recording" : "Survey + build runs the route agent. Or issue Flight, Landing, Walk and Haul. Fixed trestle supports are assumed after assembly."
        }
        if let ss=f.squads,let supplies=f.stores {
            let selected=ss[site.chosen-1]
            detail.stringValue="Crew \(site.chosen) · \(selected.state) · \(selected.queued) orders   |   Timber \(supplies.wood)   Earth \(String(format:"%.2f",supplies.earth)) m³   Water \(Int(supplies.water)) L   Rope \(Int(supplies.rope)) m   |   48 workers · instant relief"
            state.stringValue=replay ? "Replay · orders disabled" : "Select crew + tool, click ground to queue, right-click to move. Scroll to zoom. Run starts work. Foreman tests a roller haul."
        }
    }
    @objc func toggle(){guard !frames.isEmpty else{return};
        if timeline==nil && live && frames.last!.done {live=false;present(true);return}
        if timeline != nil {if replayTime>=1{renderTime(0)};playing.toggle();play.title=playing ? "Pause":"Play";lastTick=now;return}
        if !playing && live && cursor==frames.count-1 && frames.last?.build?.waiting==true && frames.last?.done==false{survey();return};if !playing && cursor==frames.count-1 && (!live || frames[cursor].done){rewind()};playing.toggle();play.title=playing ? "Pause":"Run";replayTime=frames[cursor].time}
    @objc func order(){
        playing=false;play.title="Run"
        guard live,cursor==frames.count-1,let f=frames.last,!f.done else{return}
        if f.team=="UP"{flight();return}
        if f.team=="RTS"{camera.selectItem(at:6);changeCamera();return}
        let alert=NSAlert();alert.messageText=f.team=="F" ? "Dispatch the next available carrier":"Take over this attempt"
        alert.informativeText=f.team=="F" ? "New assignments only. Filled jars keep their current destinations.":"A manual command replaces automatic search for this attempt. No pose changes."
        let field=NSTextField(frame:NSRect(x:0,y:0,width:450,height:25));field.stringValue=#"{"op":"release"}"#
        if f.team=="H"{alert.accessoryView=field;alert.addButton(withTitle:"Issue command")}else{alert.addButton(withTitle:"Far first");alert.addButton(withTitle:"Near first")}
        alert.addButton(withTitle:"Cancel");let answer=alert.runModal()
        guard !pending,answer == .alertFirstButtonReturn || (f.team=="F" && answer == .alertSecondButtonReturn) else{return}
        var cmd=["op":"dispatch","policy":answer == .alertFirstButtonReturn ? "far":"near"] as [String:Any]
        if f.team=="H"{guard let obj=try? JSONSerialization.jsonObject(with:Data(field.stringValue.utf8)) as? [String:Any] else{return fail("Invalid JSON command")};cmd=obj}
        send(["op":"issue","command":cmd])
    }
    @objc func changeCamera(){site.mode=camera.indexOfSelectedItem;if timeline != nil{renderTime(replayTime)}else{show()}}
    @objc func scrub(){guard !pending && !frames.isEmpty else{return};playing=false;if timeline==nil && frames.last!.done {let value=slider.doubleValue/slider.maxValue;live=false;present(false);slider.doubleValue=value};if timeline != nil {play.title="Play";renderTime(slider.doubleValue);return};play.title="Run";cursor=min(slider.integerValue,frames.count-1);if frames[cursor].team=="UP" && cursor==0{speed.selectItem(at:6)};show()}
    @objc func rewind(){slider.integerValue=0;scrub()}
    @objc func showFolder(){NSWorkspace.shared.open(recordings)}
    @objc func loadFile(){playing=false;play.title="Run";let panel=NSOpenPanel();panel.directoryURL=recordings;panel.showsHiddenFiles=true;if let type=UTType(filenameExtension:"jsonl"){panel.allowedContentTypes=[type]};if panel.runModal() == .OK,let url=panel.url {readReplay(url)}}
    func readReplay(_ url:URL){guard !pending else{return};do{
        guard (try url.resourceValues(forKeys:[.fileSizeKey]).fileSize ?? 0)<256_000_000 else{return fail("Replay exceeds 256 MB")}
        let lines=try Data(contentsOf:url).split(separator:10);let decoded=try lines.map{try JSONDecoder().decode(Frame.self,from:Data($0))}
        guard !decoded.isEmpty,decoded.allSatisfy({$0.valid && $0.team==decoded[0].team}) else{return fail("Invalid GIZA replay")}
        guard decoded.count>1,decoded.last!.time>decoded.first!.time,zip(decoded,decoded.dropFirst()).allSatisfy({$0.time <= $1.time}) else{return fail("No elapsed motion in this recording. Click Watch ascent for the latest complete run.")}
        var bays=[Bay]()
        for item in decoded {if let b=item.build {bays+=b.add;guard bays.count==b.count else{return fail("Incomplete geometry recording")}}}
        try writer?.close();writer=nil;live=false;frames=decoded;site.catalog=bays;site.team="";runURL=url;slider.maxValue=Double(max(1,frames.count-1));site.mode=decoded[0].team=="UP" ? 5:decoded[0].team=="RTS" ? 6:decoded[0].team=="F" ? 1:0;camera.selectItem(at:site.mode);present(!smoke)
    }catch{fail(error.localizedDescription)}}
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool{true}
    func applicationWillTerminate(_ notification:Notification){try? writer?.close();try? input.fileHandleForWriting.close();if engine.isRunning{engine.terminate()}}
}
let app=NSApplication.shared,delegate=Field();app.setActivationPolicy(.regular);app.delegate=delegate;app.run()
