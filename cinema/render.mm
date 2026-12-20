#include <string>
#import <QuartzCore/QuartzCore.h>
#import <AppKit/AppKit.h>
#import <Metal/Metal.h>
#import <AVFoundation/AVFoundation.h>
#import <simd/simd.h>
#include <algorithm>
#include <vector>
#include <cmath>
#include <random>
using namespace std;
using P=simd_float3;using Q=simd_float4;
P v(float x,float y,float z){return {x,y,z};}Q q(P p,float w=0){return {p.x,p.y,p.z,w};}
float sat(float t){return max(0.f,min(1.f,t));}float ease(float t){t=sat(t);return t*t*(3-2*t);}P norm(P x){return simd_normalize(x);}P cross(P a,P b){return simd_cross(a,b);}P X={1,0,0},Y={0,1,0},Z={0,0,1};
struct V {Q p,n,c;};struct U{Q eye,dir,right,up,sun,sx,sy,center,sky,info,fade;};
vector<V> geo;U u;int W=3840,H=2160,FPS=24;
#include "world.h"
id<MTLDevice> dev;id<MTLCommandQueue> queue;id<MTLLibrary> lib;
id<MTLRenderPipelineState> pSun,pSky,pObj,pPost;id<MTLDepthStencilState> zstate;
id<MTLTexture> tex,zmap,zbuf,col,overlay;id<MTLBuffer> dataV;
const MTLPixelFormat depth=MTLPixelFormatDepth32Float,hdr=MTLPixelFormatRGBA16Float,video=MTLPixelFormatBGRA8Unorm;
void die(NSString *msg){fprintf(stderr,"%s\n",msg.UTF8String);exit(2);}
id<MTLRenderPipelineState> pipeline(NSString *a,NSString *b,MTLPixelFormat fmt,bool z){MTLRenderPipelineDescriptor *d=[MTLRenderPipelineDescriptor new];d.vertexFunction=[lib newFunctionWithName:a];if(b)d.fragmentFunction=[lib newFunctionWithName:b];d.colorAttachments[0].pixelFormat=fmt;if(z)d.depthAttachmentPixelFormat=depth;NSError *err=nil;auto r=[dev newRenderPipelineStateWithDescriptor:d error:&err];if(!r)die(err.description);return r;}
id<MTLTexture> target(int w,int h,MTLPixelFormat fmt,bool mip=false,bool cpu=false){auto d=[MTLTextureDescriptor texture2DDescriptorWithPixelFormat:fmt width:w height:h mipmapped:mip];d.usage=MTLTextureUsageShaderRead|MTLTextureUsageRenderTarget;d.storageMode=cpu?MTLStorageModeShared:MTLStorageModePrivate;return [dev newTextureWithDescriptor:d];}
uint hash32(uint x){x^=x>>16;x*=0x7feb352d;x^=x>>15;x*=0x846ca68b;x^=x>>16;return x;}
float noise(float x,float y,int period,int seed){int i=floor(x),j=floor(y);auto f=[&](int a,int b){return (hash32(((a%period)*59557u+(b%period)*811u)^seed)&65535)/65535.f;};float u=ease(x-i),v=ease(y-j);return (1-u)*((1-v)*f(i,j)+v*f(i,j+1))+u*((1-v)*f(i+1,j)+v*f(i+1,j+1));}
void setup(){dev=MTLCreateSystemDefaultDevice();queue=[dev newCommandQueue];NSError *e=nil;lib=[dev newLibraryWithSource:[NSString stringWithContentsOfFile:@"stone.metal" encoding:NSUTF8StringEncoding error:&e] options:nil error:&e];if(!lib)die(e.description);
 pSun=pipeline(@"shadow",nil,MTLPixelFormatInvalid,true);pSky=pipeline(@"full",@"backdrop",hdr,true);pObj=pipeline(@"mainV",@"surface",hdr,true);pPost=pipeline(@"full",@"finish",video,false);
 auto z=[MTLDepthStencilDescriptor new];z.depthCompareFunction=MTLCompareFunctionLess;z.depthWriteEnabled=true;zstate=[dev newDepthStencilStateWithDescriptor:z];
 zmap=target(4096,4096,depth);zbuf=target(W,H,depth);col=target(W,H,hdr);tex=target(1024,1024,MTLPixelFormatRGBA8Unorm,true,true);overlay=target(3840,2160,video,false,true);
 vector<uint8_t> d(1024*1024*4);for(int y=0;y<1024;y++)for(int x=0;x<1024;x++){int i=4*(y*1024+x);float a=0;for(int f=8;f<=1024;f*=2)a+=(noise(x*f/1024.f,y*f/1024.f,f,256+f)-.5)*.48*pow(8.f/f,.40f);d[i]=hash32(i)&255;d[i+1]=255*sat(.5+a);d[i+2]=255*noise(x/8.f,y/8.f,128,163);d[i+3]=255;}
 [tex replaceRegion:MTLRegionMake2D(0,0,1024,1024) mipmapLevel:0 withBytes:d.data() bytesPerRow:4096];auto cmd=[queue commandBuffer];auto b=[cmd blitCommandEncoder];[b generateMipmapsForTexture:tex];[b endEncoding];[cmd commit];[cmd waitUntilCompleted];}
#include "titles.h"
void pass(id<MTLCommandBuffer> cmd,int kind,id<MTLTexture> out){auto d=[MTLRenderPassDescriptor renderPassDescriptor];if(kind!=0){auto c=d.colorAttachments[0];c.texture=kind==1?col:out;c.loadAction=MTLLoadActionDontCare;c.storeAction=MTLStoreActionStore;}
 if(kind!=2){auto z=d.depthAttachment;z.texture=kind==0?zmap:zbuf;z.loadAction=MTLLoadActionClear;z.clearDepth=1;z.storeAction=MTLStoreActionStore;}
 auto e=[cmd renderCommandEncoderWithDescriptor:d];[e setVertexBytes:&u length:sizeof u atIndex:1];[e setFragmentBytes:&u length:sizeof u atIndex:1];
 if(kind==2){[e setRenderPipelineState:pPost];[e setFragmentTexture:col atIndex:0];[e setFragmentTexture:zbuf atIndex:1];[e setFragmentTexture:overlay atIndex:2];[e drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:3];}
 else {if(kind==1){[e setRenderPipelineState:pSky];[e setFragmentTexture:tex atIndex:0];[e drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:3];[e setFragmentTexture:zmap atIndex:1];}
 [e setDepthStencilState:zstate];[e setRenderPipelineState:kind?pObj:pSun];[e setVertexBuffer:dataV offset:0 atIndex:0];[e drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:geo.size()];}
 [e endEncoding];}
void render(int shot,float f,id<MTLTexture> dst){geo.clear();world(shot,f);u.info.x=W;u.info.y=H;u.sky.z=shot*7+f*7;u.fade.x=ease(f*10)*ease((1-f)*10);u.fade.y=ease(f*16+.55)*ease((1-f)*16+.55);if(shot==0)u.fade.y*=ease(f*6);if(shot==16)u.fade.y*=ease((1-f)*6);
 static int prev=-1;if(prev!=shot){titles(shot);prev=shot;}
 size_t len=geo.size()*sizeof(V);if(!dataV||len>dataV.length)dataV=[dev newBufferWithLength:len+4096*1024 options:MTLResourceStorageModeShared];memcpy(dataV.contents,geo.data(),len);
 auto cmd=[queue commandBuffer];for(int k=0;k<3;k++)pass(cmd,k,dst);[cmd commit];[cmd waitUntilCompleted];if(cmd.error)die(cmd.error.description);
}
void still(int k,float t){auto out=target(W,H,video,false,true);render(k,t,out);vector<uint8_t> bytes(W*H*4);[out getBytes:bytes.data() bytesPerRow:W*4 fromRegion:MTLRegionMake2D(0,0,W,H) mipmapLevel:0];auto space=CGColorSpaceCreateDeviceRGB();auto ctx=CGBitmapContextCreate(bytes.data(),W,H,8,W*4,space,kCGBitmapByteOrder32Little|kCGImageAlphaPremultipliedFirst);auto img=CGBitmapContextCreateImage(ctx);auto rep=[[NSBitmapImageRep alloc] initWithCGImage:img];[[rep representationUsingType:NSBitmapImageFileTypeJPEG properties:@{NSImageCompressionFactor:@.94}]writeToFile:[NSString stringWithFormat:@"../.local/cinema/%02d.jpg",k] atomically:YES];CGImageRelease(img);CGContextRelease(ctx);CGColorSpaceRelease(space);}
int main(int argc,char**argv){@autoreleasepool{[NSApplication sharedApplication];bool stills=argc<2||string(argv[1])=="test";if(stills){W=1280;H=720;}setup();
 if(stills){for(int i=0;i<N;i++)if(argc<3||atoi(argv[2])==i)@autoreleasepool{still(i,argc>=4?atof(argv[3]):.52);}return 0;}
 NSString *path=[NSString stringWithUTF8String:argv[1]];NSError *err=nil;auto writer=[[AVAssetWriter alloc] initWithURL:[NSURL fileURLWithPath:path] fileType:AVFileTypeMPEG4 error:&err];if(!writer)die(err.description);
 auto input=[AVAssetWriterInput assetWriterInputWithMediaType:AVMediaTypeVideo outputSettings:@{AVVideoCodecKey:AVVideoCodecTypeH264,AVVideoWidthKey:@(W),AVVideoHeightKey:@(H),AVVideoCompressionPropertiesKey:@{AVVideoAverageBitRateKey:@22500000,AVVideoExpectedSourceFrameRateKey:@(FPS),AVVideoMaxKeyFrameIntervalKey:@48,AVVideoProfileLevelKey:AVVideoProfileLevelH264HighAutoLevel}}];
 auto ad=[AVAssetWriterInputPixelBufferAdaptor assetWriterInputPixelBufferAdaptorWithAssetWriterInput:input sourcePixelBufferAttributes:@{(id)kCVPixelBufferPixelFormatTypeKey:@(kCVPixelFormatType_32BGRA),(id)kCVPixelBufferWidthKey:@(W),(id)kCVPixelBufferHeightKey:@(H),(id)kCVPixelBufferMetalCompatibilityKey:@YES,(id)kCVPixelBufferIOSurfacePropertiesKey:@{}}];[writer addInput:input];if(![writer startWriting])die(writer.error.description);[writer startSessionAtSourceTime:kCMTimeZero];CVMetalTextureCacheRef cache;CVMetalTextureCacheCreate(NULL,NULL,dev,NULL,&cache);
 int frame=0;double then=CACurrentMediaTime();for(int i:{0,1,2,3,17,4,5,6,7,8,9,18,10,11,12,13,14,15,16}){
  int total=FPS*seconds[i];for(int j=0;j<total;j++)@autoreleasepool{
   while(!input.readyForMoreMediaData){if(writer.status!=AVAssetWriterStatusWriting)die(writer.error.description);[NSThread sleepForTimeInterval:.002];}
   CVPixelBufferRef b;auto stat=CVPixelBufferPoolCreatePixelBuffer(NULL,ad.pixelBufferPool,&b);if(stat)die(@"buffer failure");CVMetalTextureRef dst;CVMetalTextureCacheCreateTextureFromImage(NULL,cache,b,NULL,video,W,H,0,&dst);render(i,(j+.5f)/total,CVMetalTextureGetTexture(dst));if(![ad appendPixelBuffer:b withPresentationTime:CMTimeMake(frame,FPS)])die(writer.error.description);CFRelease(dst);CVPixelBufferRelease(b);frame++;
   if(argc==3&&frame==atoi(argv[2]))goto finish;
  }
  printf("sequence %d complete · %d frames · %.1f s\n",i,frame,CACurrentMediaTime()-then);fflush(stdout);
 }
 finish: [input markAsFinished];auto done=dispatch_semaphore_create(0);[writer finishWritingWithCompletionHandler:^{dispatch_semaphore_signal(done);}];dispatch_semaphore_wait(done,DISPATCH_TIME_FOREVER);if(writer.status!=AVAssetWriterStatusCompleted)die(writer.error.description);CFRelease(cache);printf("%d frames written in %.1f seconds\n",frame,CACurrentMediaTime()-then);}}
