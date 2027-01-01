// Both shorts panels follow a common pelvis. These profiles are in the
// model's bind space, metres. Keep the CPU collision shell and material
// sampling the same curve (including the inside return of the leg).
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const band=x=>Math.max(0,1-x*x)**2;
const blend=x=>x*x*(3-2*x);
export const rideDepth=.49;
export function rearDepth(look){
  const grade=clamp(((look.build||0)+.4)/1.4,0,1);
  const extra=clamp((look.sculpt?.projection||0)/100,-1,1);
  return (.017+.005*grade)*(1+extra*.93);
}
export function rearOffset(c,x,y,z){
  if(y<=.734 || y>=.950 || z>=-.026)return 0;
  const vertical=band((y-.842)/.108);
  const across=band((Math.sqrt(x*x+.000256)-.073)/.097);
  return c.projection*vertical*(.77+.23*across)*blend(clamp((-z-.026)/.091,0,1));
}
// The waistband is anchored. The load spreads down towards the turn of
// the fabric rather than translating the entire hip with the leg.
export function panelLoad(y,z){
  return band((y-.837)/.108)*blend(clamp((-z-.012)/.080,0,1));
}
export const panelSide=x=>blend(clamp(.5+x/.134,0,1));
export function panelShift(c,x,y,z,out){
  const weight=panelLoad(y,z), seat=c.seat;
  const up=seat.y+(seat.x-seat.y)*panelSide(x);
  return out.set(weight*seat.z,weight*up,weight*(seat.w+rideDepth*up));
}

// Apply before skinning for fill and ink. For a pure z offset, correct
// the slope by the inverse transpose of its Jacobian. This keeps the
// highlight on the broad arc even when the leg is turned towards camera.
export const REAR_PANEL=/* glsl */`
  if(uRest>0. && (aX.x==20. || aX.x==21.) && position.y>.729 &&
     position.y<.950 && position.z<-.012) {
    float ax=length(vec2(position.x,.016));
    float w=(ax-.073)/.097;
    float l=max(0.,1.-w*w);
    float crossWidth=.77+.23*l*l;
    float h=(position.y-.842)/.108;
    float v=max(0.,1.-h*h);
    float r=clamp((-position.z-.026)/.091,0.,1.);
    float f=r*r*(3.-2.*r);
    float extent=uProjection*crossWidth;
    p.z-=extent*v*v*f;
    vec3 grad=vec3(-.92*uProjection*w*l*position.x/(ax*.097)*v*v*f,
                   -4.*extent*h*v*f/.108, -6.*r*(1.-r)*extent*v*v/.091);
    n=normalize(n+grad*n.z/(1.-grad.z));

    h=(position.y-.837)/.108;
    float arch=max(0.,1.-h*h);
    float z=clamp((-position.z-.012)/.080,0.,1.);
    float rear=z*z*(3.-2.*z);
    float side=clamp(.5+position.x/.134,0.,1.);
    float ride=mix(uSeat.y,uSeat.x,side*side*(3.-2.*side));
    vec3 shift=vec3(uSeat.z,ride,uSeat.w+${rideDepth}*ride);
    float weight=arch*arch*rear;
    p+=weight*shift;
    vec3 slope=vec3(0.,-4.*h*arch*rear/.108,-6.*arch*arch*z*(1.-z)/.080);
    float split=weight*(uSeat.x-uSeat.y)*6.*side*(1.-side)/.134;
    n.x-=split*(n.y+${rideDepth}*n.z);
    n=normalize(n-slope*dot(n,shift)/(1.+dot(slope,shift)));
  }
`;
