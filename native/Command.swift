import AppKit
import SceneKit

struct Squad: Decodable {
    let cargo:String?,crew:Int; var x,z:Double; let state:String, carrying:Bool, queued:Int, target:[Double]?
}
struct Stores: Decodable {let wood:Int,earth,rope,water:Double}
let palette=[0x1b8b8d,0xb74231,0x4860b0,0x9463a0,0x387241,0xbc7620]
let actions=["move","beam","plank","log","chock","bank","pad","tank","press","haul"]
let labels=["Move","Beam","Plank","Roller","Chock","Ramp","Pad","Tank","Press","Haul"]

extension Site {
    func groundPoint(_ event:NSEvent)->(Double,Double)? {
        let p=convert(event.locationInWindow,from:nil)
        let a=unprojectPoint(SCNVector3(p.x,p.y,0)),b=unprojectPoint(SCNVector3(p.x,p.y,1))
        guard b.y<a.y else{return nil};let t=a.y/(a.y-b.y)
        return ((Double(a.x+t*(b.x-a.x))*4).rounded()/4,(Double(a.z+t*(b.z-a.z))*4).rounded()/4)
    }
    func commandClick(_ event:NSEvent)->Bool {
        guard team=="RTS",mode==6 else{return false}
        let p=convert(event.locationInWindow,from:nil)
        if event.type == .leftMouseDown {
            for hit in hitTest(p,options:nil){var node:SCNNode?=hit.node
                while let n=node {if let tag=n.name,tag.hasPrefix("crew"),let i=Int(tag.dropFirst(4)){selectCrew?(i);return true};node=n.parent}
            }
        }
        if let (x,z)=groundPoint(event){sendOrder?(x,z,event.type == .rightMouseDown)}
        return true
    }
    func buildCamp(_ root:SCNNode){
        groups=[];rings=[];loads=[];destinations=[];lines=[];timber=[];earth=[]
        // Survey marks and a visible perimeter show where crew orders are legal.
        for i in 0...35 {
            let c=i%5==0 ? 0xcba36c:0xd7af77
            box(root,v(-75,0.002,40+Double(i)),v(32,0.004,0.026),c)
            if i<=32{box(root,v(Double(i)-91,0.002,57.5),v(0.026,0.004,35),c)}
        }
        for d in [-1.0,1.0]{
            box(root,v(-75,0.018,57.5+d*17.5),v(32,0.035,0.08),0x93663c)
            box(root,v(-75+d*16,0.018,57.5),v(0.08,0.035,35),0x93663c)
        }
        for k in 0..<2 {
            let z=54.0+Double(k)*7
            box(root,v(-83,0.07,z),v(3.6,0.14,4),0x946343)
            for dx in [-1.75,1.75]{for dz in [-1.94,1.94]{box(root,v(-83+dx,1.32,z+dz),v(0.15,2.64,0.15),0x65361f)}}
            for i in 0..<8 {box(root,v(-83,2.65,z-1.75+Double(i)/2),v(4,0.11,0.5),i%2==0 ? 0xf2ddac:(k==0 ? 0x196664:0x983e2c))}
            for d in [-1.0,1.0] {box(root,v(-83+d*1.72,0.51,z),v(0.14,0.88,3.9),0x784526)}
        }
        for i in 0..<24 {timber.append(box(root,v(-83,0.35+0.29*Double(i/6),52.45+0.61*Double(i%6)),v(3.15,0.25,0.42),i%2==0 ? 0x9a542b:0x733e22))}
        for i in 0..<12 {earth.append(box(root,v(-83,0.39+Double(i/4)*0.48,59.65+Double(i%4)*0.90),v(3.2,0.48,0.88),0xb77f4b))}
        // Covered vessels are stock at the depot, not open water in midair.
        for i in 0..<4 {
            let vessel=SCNCylinder(radius:0.43,height:1.32);vessel.firstMaterial!.diffuse.contents=color(0xb25e34)
            let pot=SCNNode(geometry:vessel);pot.position=v(-84.5+Double(i),0.66,57.5);root.addChildNode(pot)
            box(pot,v(0,0.69,0),v(0.78,0.06,0.78),0x387e89)
        }
        for (i,col) in palette.enumerated() {
            let crew=SCNNode();root.addChildNode(crew);crew.name="crew\(i+1)";groups.append(crew)
            let ring=SCNTorus(ringRadius:1.15,pipeRadius:0.052);ring.firstMaterial!.diffuse.contents=color(0xffec93);ring.firstMaterial!.emission.contents=color(0x9d8130)
            let indicator=SCNNode(geometry:ring);crew.addChildNode(indicator);indicator.position.y=0.08;rings.append(indicator)
            for j in 0..<8 {
                let person=SCNNode();crew.addChildNode(person);person.position=v((Double(j%4)-1.5)*0.51,0,j<4 ? -0.34:0.34)
                for side in [-0.09,0.09]{box(person,v(side,0.33,0),v(0.12,0.66,0.15),0x774327)}
                box(person,v(0,0.76,0),v(0.35,0.36,0.3),0xf2dfbe)
                box(person,v(0,1.15,0),v(0.34,0.52,0.29),col)
                box(person,v(0,1.54,0),v(0.27,0.28,0.25),0x9b5a38)
                box(person,v(0,1.7,0),v(0.32,0.1,0.3),col)
            }
            loads.append(box(crew,v(0,1.89,0),v(2.5,0.17,0.36),0x784427))
            let flag=SCNNode();root.addChildNode(flag);destinations.append(flag)
            box(flag,v(0,0.7,0),v(0.07,1.4,0.07),0x422c1a);box(flag,v(0.31,1.24,0),v(0.62,0.46,0.06),col)
            lines.append(box(root,v(0,0,0),v(0.045,1,0.045),0x4f3524))
        }
    }
    func updateCamp(_ f:Frame){
        guard let squads=f.squads,let stock=f.stores else{return}
        for (i,n) in timber.enumerated(){n.isHidden=i>=stock.wood}
        for (i,n) in earth.enumerated(){n.isHidden=Double(i)>=stock.earth}
        for (i,s) in squads.enumerated(){
            groups[i].position=v(s.x,0,s.z);rings[i].isHidden=chosen != s.crew;loads[i].isHidden = !s.carrying
            loads[i].geometry?.firstMaterial?.diffuse.contents=color(s.cargo=="jars" ? 0x398897:s.cargo=="earth" ? 0xaf7e51:0x784427)
            loads[i].scale.x=s.cargo=="timber" ? 1:0.55
            destinations[i].isHidden=s.target==nil
            if let t=s.target,t.count==2{destinations[i].position=v(t[0],0,t[1])}
            let line=lines[i];line.isHidden=s.state != "Haul"
            if !line.isHidden {let a=stone.simdPosition,b=groups[i].simdPosition+SIMD3<Float>(0,1.1,0);line.simdPosition=(a+b)/2;line.simdScale.y=simd_length(b-a);line.simdOrientation=simd_quatf(from:SIMD3<Float>(0,1,0),to:simd_normalize(b-a))}
        }
        if mode==6 {camera.position=v(panX-2,35*zoom,panZ+25.5*zoom);camera.look(at:v(panX,0,panZ))}
    }
    func slope(_ t:Part)->SCNGeometry {
        let a=t.d[0]/2,b=t.d[1]/2,c=t.d[2]/2
        let source=SCNGeometrySource(vertices:[v(-a,-b,-c),v(a,-b,-c),v(a,b,-c),v(-a,-b,c),v(a,-b,c),v(a,b,c)])
        let faces=SCNGeometryElement(indices:[Int32(0),2,1,3,4,5,0,1,4,0,4,3,1,2,5,1,5,4,0,3,5,0,5,2],primitiveType:.triangles)
        let g=SCNGeometry(sources:[source],elements:[faces]);let m=SCNMaterial();m.diffuse.contents=color(0xab7542);m.isDoubleSided=true;m.lightingModel = .constant;g.materials=[m];return g
    }
}

extension Field {
    func commands()->NSStackView {
        crew.addItems(withTitles:(1...6).map{"Crew \($0)"});crew.target=self;crew.action=#selector(selectGroup)
        action.selectedSegment=0;action.target=self;action.action=#selector(selectGroup)
        turn.addItems(withTitles:["0°","90°","180°","270°"])
        count.addItems(withTitles:(1...6).map{"\($0*8) pullers"});count.selectItem(at:5)
        action.controlSize = .small
        let row=NSStackView(views:[crew,action,turn,count,button("Relief",#selector(relieve)),button("Foreman",#selector(demo)),button("Halt",#selector(halt))]);row.spacing=6
        site.selectCrew={ [weak self] id in self?.crew.selectItem(at:id-1);self?.selectGroup() }
        site.sendOrder={ [weak self] x,z,right in guard let self else{return};let cmd=right ? "move":actions[self.action.selectedSegment];self.queue(["op":cmd,"crew":self.site.chosen,"x":x,"z":z,"turn":self.turn.indexOfSelectedItem,"groups":self.count.indexOfSelectedItem+1]) }
        return row
    }
    @objc func selectGroup(){site.chosen=crew.indexOfSelectedItem+1;show()}
    @objc func demo(){queue(["op":"foreman"]);if !playing && live && cursor==frames.count-1 {toggle()}}
    @objc func relieve(){queue(["op":"swap","crew":site.chosen])}
    @objc func halt(){orders=[];queue(["op":"stop"])}
    func queue(_ cmd:[String:Any]){
        guard live,cursor==frames.count-1,(frames.last?.team=="RTS" || frames.last?.team=="UP"),frames.last?.done==false else{return}
        orders.append(cmd);flushOrders()
    }
    func flushOrders(){guard !pending,!orders.isEmpty else{return};send(["op":"issue","command":orders.removeFirst()])}
}
