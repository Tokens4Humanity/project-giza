import AppKit
import SceneKit

// Presentation time only. Never feed interpolated states back to the engine.
struct Timeline {
    let marks:[Double]
    init(_ frames:[Frame]) {
        let a=frames.first!.time, b=frames.last!.time
        let split=frames.first(where:{$0.build?.mode=="haul"})?.time ?? a
        marks=frames.map{ f in
            if split>a && split<b {
                return f.time<=split ? 0.52*(f.time-a)/(split-a) : 0.52+0.48*(f.time-split)/(b-split)
            }
            return (f.time-a)/max(b-a,0.000001)
        }
    }
    func sample(_ position:Double)->(Int,Double){
        if position<=0 {return (0,0)}
        var lo=0,hi=marks.count
        while lo<hi {let mid=(lo+hi)/2;if marks[mid]<=position{lo=mid+1}else{hi=mid}}
        let i=max(0,lo-1);guard i+1<marks.count else{return (i,0)}
        return (i,(position-marks[i])/(marks[i+1]-marks[i]))
    }
}
func blend(_ a:[Double],_ b:[Double],_ t:Double)->[Double]{zip(a,b).map{$0+($1-$0)*t}}
extension Frame {
    func visual(_ next:Frame,_ t:Double)->Frame {
        guard t>0,trial==next.trial else{return self}
        var f=self
        f.time=time+(next.time-time)*t;f.load=blend(load,next.load,t)
        let first=simd_quatd(ix:q[0],iy:q[1],iz:q[2],r:q[3]),second=simd_quatd(ix:next.q[0],iy:next.q[1],iz:next.q[2],r:next.q[3])
        let rot=simd_slerp(first,second,t).vector;f.q=[rot.x,rot.y,rot.z,rot.w]
        if var b=build,let other=next.build {
            if b.mode=="haul" && other.mode=="haul" || (b.mode==other.mode && b.massTrips==other.massTrips){
                b.crewPos=blend(b.crewPos,other.crewPos,t)
                b.teams=zip(b.teams,other.teams).map{blend($0,$1,t)}
            }
            if other.count>b.count {
                let count=Double(other.count-b.count)*t
                let index=Int(count);b.count+=index
                if index<other.add.count {b.part=other.add[index];b.progress=count-Double(index)}
            }
            f.build=b
        }
        if let a=squads,let b=next.squads {f.squads=zip(a,b).map{u,v in var s=u;s.x+=(v.x-u.x)*t;s.z+=(v.z-u.z)*t;return s}}
        if team=="F" {f.water=blend(water,next.water,t);f.carriers=zip(carriers,next.carriers).map{a,b in a[0]>=0 && b[0]>=0 && (a[1]>0)==(b[1]>0) ? blend(a,b,t):a}}
        return f
    }
}
extension Field {
    var length:Double { [15.0,30,60,120][duration.indexOfSelectedItem] }
    var now:Double {ProcessInfo.processInfo.systemUptime}
    func renderTime(_ t:Double){
        guard let line=timeline else{return}
        replayTime=min(1,max(0,t));let (i,alpha)=line.sample(replayTime);cursor=i
        let f=i+1<frames.count ? frames[i].visual(frames[i+1],alpha):frames[i]
        show(f);slider.doubleValue=replayTime
        let stage=f.build.map{$0.mode=="haul" ? (replayTime>=1 && f.done ? "Arrival":"Haul"):$0.mode=="walk" ? "Inspection":"Construction"} ?? f.team
        let building=f.build != nil && f.build?.mode != "haul"
        let elevation=building ? (f.build?.tip[1] ?? 0):max(0,f.load[1]+72.85)
        info.stringValue=String(format:"TIMELAPSE   ·   %.1f / %.0f sec    ·    %@    ·    %.2f m %@    ·    %.1f simulated hours",replayTime*length,length,stage,elevation,building ? "deck":"rise",f.time/3600)
        state.stringValue=(replayTime>=1 ? "End · \(f.phase)":"\(frames.count) recorded frames · drag to seek")+"    /    \(runURL?.lastPathComponent ?? "")"
    }
    func playbackTick(){
        let stamp=now,elapsed=max(0,stamp-lastTick);lastTick=stamp
        renderTime(replayTime+elapsed/length)
        if replayTime>=1 {playing=false;play.title="Replay"}
    }
    func present(_ autoplay:Bool){
        timeline=Timeline(frames);slider.maxValue=1;slider.minValue=0
        speed.isHidden=true;duration.isHidden=false;paletteBar.isHidden=true;climbBar.isHidden=true
        playing=autoplay;play.title=playing ? "Pause":"Play";renderTime(0);lastTick=now
    }
    @objc func latestAscent(){
        playing=false
        if pending {DispatchQueue.main.asyncAfter(deadline:.now()+0.06){self.latestAscent()};return}
        let files=(try? FileManager.default.contentsOfDirectory(at:recordings,includingPropertiesForKeys:[.contentModificationDateKey,.fileSizeKey])) ?? []
        let ordered=files.filter{$0.lastPathComponent.hasPrefix("GIZA-UP-") && $0.pathExtension=="jsonl"}.sorted{(try? $0.resourceValues(forKeys:[.contentModificationDateKey]).contentModificationDate) ?? .distantPast > (try? $1.resourceValues(forKeys:[.contentModificationDateKey]).contentModificationDate) ?? .distantPast}
        for file in ordered {
            guard let h=try? FileHandle(forReadingFrom:file) else{continue};defer{try? h.close()}
            guard let n=try? h.seekToEnd(),n>1000,(try? h.seek(toOffset:n>262144 ? n-262144:0)) != nil,
                let last=h.readDataToEndOfFile().split(separator:10).last,let frame=try? JSONDecoder().decode(Frame.self,from:Data(last)),frame.done,frame.team=="UP",frame.phase=="At target · settled" else{continue}
            readReplay(file);return
        }
        fail("No completed ascent yet. Select UP → New trial → Survey + build.")
    }
}
