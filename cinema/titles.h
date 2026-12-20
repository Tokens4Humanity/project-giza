struct Card {const char *tag,*head,*line;};
Card script[N]={
 {"PROJECT  GIZA     /     A CONSTRUCTION HYPOTHESIS","The roads within the stone","Khufu’s Great Pyramid    ·    Giza, Egypt    ·    Fourth Dynasty"},
 {"01     /     SURVEY    +    RECONSTRUCTION","A square on living rock","Each side measured about 230 m. Natural limestone forms part of the base."},
 {"02     /     ROSELL ROIG’S EDGE-RAMP MODEL","Leave a road in the masonry","As each course rises, builders leave a strip of blocks out along the edge."},
 {"03     /     PROPOSED TRAFFIC PATTERN","Four roads wind upward","Three lanes carry stone up. The fourth brings people and empty sledges down."},
 {"04     /     HAULING RECONSTRUCTION","A climb of seven degrees","On a lane about 3.8 m wide, a crew draws a loaded sledge over a leveled track."},
 {"05     /     PROPOSED CORNER PLATFORM","The turn controls the pace","The crew pivots the sledge through 90° before the next load reaches the corner."},
 {"06     /     PROPOSED HEAVY-LIFT SEQUENCE","Granite takes another route","In this model, crews lever heavy beams up short 3–4° slopes, one course at a time."},
 {"07     /     MEASURED CHAMBER  ·  PLACEMENT ILLUSTRATED","Nine beams across the King’s Chamber","The ceiling spans 5.23 m. Its underside is about 48.84 m above the pavement."},
 {"08     /     2024 LASER SURVEY  ·  SIMULATED SCAN","Reading the granite joints","Laser surveys record exposed surfaces. They cannot reveal the entire hidden structure."},
 {"09     /     SURVEY-BASED SECTION  ·  SHAFTS ENLARGED","Four narrow shafts","The upper shafts reach the exposed faces. Blocking stones obstruct the lower pair."},
 {"10     /     MUON IMAGING  ·  SCHEMATIC LOCATION","A void above the Grand Gallery","In 2017, researchers reported a low-density region at least 30 m long. Its purpose is unknown."},
 {"11     /     NORTH FACE  ·  SCHEMATIC SECTION","A second discovery","A corridor about 9 m long lies behind the chevrons. Neither finding proves a spiral ramp."},
 {"12     /     RETURN TO THE CONSTRUCTION MODEL","Half the height, seven eighths of the volume","Above 73.3 m, only one eighth of the ideal pyramid’s volume remains to be built."},
 {"13     /     THE SUMMIT  ·  MODEL SEQUENCE","Four lanes become two, then one","As the working surface narrows, the model retires routes until only one remains."},
 {"14     /     PROPOSED CLOSURE","The final journey is downward","Crews remove the temporary track, fill the recesses and finish the limestone casing."},
 {"15     /     ORIGINAL ENVELOPE RECONSTRUCTED","An original height of 146.6 metres","The monument survives. How its builders reached the summit remains an open question."},
 {"PROJECT  GIZA     /     RESEARCH FILM","The integrated edge-ramp hypothesis","V. L. Rosell Roig  ·  npj Heritage Science (2026)  ·  doi:10.1038/s40494-026-02405-x"},
 {"ROUTE STUDY     /     FOUR-START VARIANT","One face gives way to the next","Gold traces three proposed ascent routes. The blue route is reserved for the return."},
 {"SHAFT DETAIL     /     EXPLODED RECONSTRUCTION","Fitting a shaft between the stones","A grooved cover sits on a separate floor. Wedges fit the incline into horizontal masonry."}
};
void titles(int k){
 vector<unsigned char> bytes(3840*2160*4);auto space=CGColorSpaceCreateDeviceRGB();auto ctx=CGBitmapContextCreate(bytes.data(),3840,2160,8,3840*4,space,kCGBitmapByteOrder32Little|kCGImageAlphaPremultipliedFirst);
 [NSGraphicsContext saveGraphicsState];NSGraphicsContext.currentContext=[NSGraphicsContext graphicsContextWithCGContext:ctx flipped:NO];
 CGFloat stops[]={0, .45,1},cols[]={.016,.034,.047,.95,.025,.044,.06,.68,.045,.08,.11,.0};auto grad=CGGradientCreateWithColorComponents(space,cols,stops,3);CGContextDrawLinearGradient(ctx,grad,CGPointMake(0,0),CGPointMake(0,k==16?1460:820),0);
 auto text=[&](const char*s,float x,float y,float size,NSString*font,NSColor*c,float gap=0){NSString*str=[NSString stringWithUTF8String:s];NSFont *ft=[NSFont fontWithName:font size:size]?:[NSFont systemFontOfSize:size];NSDictionary *attr=@{NSFontAttributeName:ft,NSForegroundColorAttributeName:c,NSKernAttributeName:@(gap)};[str drawAtPoint:NSMakePoint(x,y) withAttributes:attr];};
 auto amber=[NSColor colorWithRed:1 green:.805 blue:.5 alpha:1],ivory=[NSColor colorWithRed:1 green:.976 blue:.934 alpha:1];int shift=k==16?380:0;
 [amber setFill];NSRectFill(NSMakeRect(197,427+shift,95,5));
 text(script[k].tag,322,405+shift,37,@"AvenirNext-DemiBold",amber,4);
 text(script[k].head,190,233+shift,k==0?146:112,@"Baskerville",ivory);
 text(script[k].line,198,143+shift,55,@"AvenirNext-Medium",ivory);
 if(k==16){text("SURVEY     W. M. F. Petrie (1883)   /   Monnier, Laroze & Ciavatti   /   Inside the Great Pyramid (2024)",199,395,44,@"AvenirNext-Medium",ivory);text("MUOGRAPHY     Morishima et al., Nature (2017)   /   Procureur et al., Nature Communications (2023)",199,316,44,@"AvenirNext-Medium",ivory);text("Original 3D reconstruction and music. No raw laser or muon data are displayed.",199,184,44,@"AvenirNext-Medium",amber);}
 [NSGraphicsContext restoreGraphicsState];CGGradientRelease(grad);CGContextRelease(ctx);CGColorSpaceRelease(space);[overlay replaceRegion:MTLRegionMake2D(0,0,3840,2160) mipmapLevel:0 withBytes:bytes.data() bytesPerRow:3840*4];}
