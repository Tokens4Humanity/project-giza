// SI units. Straight uphill path, constant speed, pull parallel to surface.
function transport({mass,mu,grade,run,effort}) {
  if (![mass,mu,grade,run,effort].every(Number.isFinite) || mass<=0 || mu<0 || grade<0 || run<=0 || effort<=0) throw RangeError('Invalid haul inputs');
  const slope=grade/100, length=run*Math.hypot(1,slope), rise=run*slope;
  const weight=mass*9.81, normal=weight*run/length;
  const drag=normal*mu, gravity=normal*slope, force=drag+gravity;
  const friction=weight*mu*run, lift=weight*rise, work=friction+lift;
  const ratio=force/effort, nearest=Math.round(ratio);
  const crew=ratio>0 && nearest>0 && Math.abs(nearest-ratio)<1e-12 ? nearest : Math.ceil(ratio);
  return {length,rise,drag,gravity,force,friction,lift,work,crew,crossover:mu?36.65/mu:null};
}
if(typeof module!=='undefined')module.exports=transport;
