// x/y tangent path from the fixed dead end to the horizontal hauling tail.
import {H,R,TOP} from './ascent.js';
export function reeve(n,y){const wheels=[],lines=[];let p=[-n*R,TOP];
 function line(x,b){lines.push([p,[x,b]]);p=[x,b]}
 function turn(x,b,start,end,spin,moving=false){wheels.push({x,b,start,end,spin,moving});p=[x+R*Math.cos(end),b+R*Math.sin(end)]}
 const pi=Math.PI;
 for(let j=0;j<n;j++){
  const moving=j%2===0,x=(2*j+1-n)*R,b=moving?y+2.45:TOP;
  line(x-R,b);turn(x,b,pi,moving?2*pi:j===n-1?pi/2:0,(moving?1:-1)*(j+1),moving);
 }
 line(4.8,TOP+R);turn(4.8,TOP,pi/2,0,-n);
 line(4.8+R,H+1+R);turn(4.8+2*R,H+1+R,pi,1.5*pi,n);
 line(7,H+1);return {wheels,lines};
}
