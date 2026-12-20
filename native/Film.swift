import AppKit
import AVFoundation
import SceneKit

// Render the same presentation timeline off-screen for a portable, silent MP4.
extension Field {
    func film(_ url:URL) throws {
        guard timeline != nil,let scene=site.scene,let device=MTLCreateSystemDefaultDevice() else{throw CocoaError(.fileReadUnknown)}
        let render=SCNRenderer(device:device,options:nil);render.scene=scene;render.pointOfView=site.camera
        let writer=try AVAssetWriter(outputURL:url,fileType:.mp4)
        let width=1280,height=720,fps=24,n=Int(length)*fps
        let input=AVAssetWriterInput(mediaType:.video,outputSettings:[AVVideoCodecKey:AVVideoCodecType.h264,AVVideoWidthKey:width,AVVideoHeightKey:height,AVVideoCompressionPropertiesKey:[AVVideoAverageBitRateKey:5_000_000]])
        let pixels=AVAssetWriterInputPixelBufferAdaptor(assetWriterInput:input,sourcePixelBufferAttributes:[kCVPixelBufferPixelFormatTypeKey as String:kCVPixelFormatType_32BGRA,kCVPixelBufferWidthKey as String:width,kCVPixelBufferHeightKey as String:height])
        writer.add(input);guard writer.startWriting() else{throw writer.error ?? CocoaError(.fileWriteUnknown)};writer.startSession(atSourceTime:.zero)
        let size=CGSize(width:width,height:height),bounds=CGRect(origin:.zero,size:size)
        for i in 0..<n {
            try autoreleasepool {
                let t=min(1,Double(i)/Double(n-fps));renderTime(t)
                let image=render.snapshot(atTime:Double(i)/Double(fps),with:size,antialiasingMode:.multisampling2X)
                var pixel:CVPixelBuffer?;guard let pool=pixels.pixelBufferPool,CVPixelBufferPoolCreatePixelBuffer(nil,pool,&pixel)==kCVReturnSuccess,let buffer=pixel else{throw CocoaError(.fileWriteUnknown)}
                CVPixelBufferLockBaseAddress(buffer,[])
                let c=CGContext(data:CVPixelBufferGetBaseAddress(buffer),width:width,height:height,bitsPerComponent:8,bytesPerRow:CVPixelBufferGetBytesPerRow(buffer),space:CGColorSpaceCreateDeviceRGB(),bitmapInfo:CGImageAlphaInfo.premultipliedFirst.rawValue|CGBitmapInfo.byteOrder32Little.rawValue)!
                c.draw(image.cgImage(forProposedRect:nil,context:nil,hints:nil)!,in:bounds)
                NSGraphicsContext.saveGraphicsState();NSGraphicsContext.current=NSGraphicsContext(cgContext:c,flipped:false)
                color(0x102027).setFill();NSRect(x:0,y:0,width:1280,height:60).fill()
                color(0x7bdcca).setFill();NSRect(x:0,y:60,width:1280*t,height:5).fill()
                let attrs:[NSAttributedString.Key:Any]=[.font:NSFont.monospacedDigitSystemFont(ofSize:21,weight:.medium),.foregroundColor:color(0xffefcf)]
                ("GIZA    /    " + info.stringValue).draw(at:NSPoint(x:30,y:17),withAttributes:attrs)
                NSGraphicsContext.restoreGraphicsState();CVPixelBufferUnlockBaseAddress(buffer,[])
                while !input.isReadyForMoreMediaData {if writer.status != .writing {throw writer.error ?? CocoaError(.fileWriteUnknown)};Thread.sleep(forTimeInterval:0.002)}
                guard pixels.append(buffer,withPresentationTime:CMTime(value:Int64(i),timescale:Int32(fps))) else{throw writer.error ?? CocoaError(.fileWriteUnknown)}
            }
        }
        input.markAsFinished();let done=DispatchSemaphore(value:0);writer.finishWriting{done.signal()};done.wait()
        guard writer.status == .completed else{throw writer.error ?? CocoaError(.fileWriteUnknown)}
        print("Video",url.path,n,"frames")
    }
}
