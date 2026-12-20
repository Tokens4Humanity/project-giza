import Foundation
import AVFoundation
import AppKit
let args=CommandLine.arguments
func asset(_ path:String)->AVURLAsset {AVURLAsset(url:URL(fileURLWithPath:path))}
if args[1]=="mux" {
 let movie=AVMutableComposition()
 for (path,kind) in [(args[2],AVMediaType.video),(args[3],AVMediaType.audio)]{
  let source=asset(path);guard let t=source.tracks(withMediaType:kind).first else{fatalError("Missing \(kind) in \(path)")};print(kind.rawValue,source.duration.seconds,t.nominalFrameRate,t.naturalSize)
  let dest=movie.addMutableTrack(withMediaType:kind,preferredTrackID:kCMPersistentTrackID_Invalid)!
  try dest.insertTimeRange(CMTimeRange(start:.zero,duration:CMTime(seconds:140,preferredTimescale:48000)),of:t,at:.zero)
 }
 let out=AVAssetExportSession(asset:movie,presetName:AVAssetExportPresetPassthrough)!
 out.outputURL=URL(fileURLWithPath:args[4]);out.outputFileType = .mp4;out.shouldOptimizeForNetworkUse=true
 let lock=DispatchSemaphore(value:0);out.exportAsynchronously{lock.signal()};lock.wait();guard out.status == .completed else {print(out.error as Any);exit(1)}
}else{
 let movie=asset(args[2]);let t=movie.tracks(withMediaType:.video)[0];print(movie.duration.seconds,t.naturalSize,t.nominalFrameRate,movie.tracks(withMediaType:.audio).count)
 let gen=AVAssetImageGenerator(asset:movie);gen.maximumSize=CGSize(width:460,height:260);gen.requestedTimeToleranceAfter = .zero;gen.requestedTimeToleranceBefore = .zero
 let result=NSImage(size:NSSize(width:1380,height:1560));result.lockFocus()
 for (i,time) in [3,9,16,24,33,39,47,56,63,70,77,88,94,101,109,118,123,129].enumerated(){let pic=try gen.copyCGImage(at:CMTime(value:Int64(time)*24,timescale:24),actualTime:nil);NSImage(cgImage:pic,size:.zero).draw(in:NSRect(x:(i%3)*460,y:(5-i/3)*260,width:460,height:260))};result.unlockFocus();try NSBitmapImageRep(data:result.tiffRepresentation!)!.representation(using:.jpeg,properties:[.compressionFactor:0.92])!.write(to:URL(fileURLWithPath:"../.local/cinema/verification.jpg"))
 let reader=try AVAssetReader(asset:movie);let src=AVAssetReaderTrackOutput(track:t,outputSettings:[kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange]);src.alwaysCopiesSampleData=false;reader.add(src);reader.startReading();var count=0;while let sample=src.copyNextSampleBuffer(){if sample.imageBuffer != nil {count+=1}};print(count,"video frames");precondition(count==3360 && t.naturalSize.width==3840 && t.naturalSize.height==2160 && movie.tracks(withMediaType:.audio).count==1)
}
