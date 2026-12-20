from pathlib import Path
import json
here=Path(__file__).resolve().parent
data=json.loads((here/'screen.json').read_text())
style='''@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;color:#17363c;background:#ecf1ef;font:11pt/1.44 -apple-system,Helvetica,sans-serif}section{background:#fffefa;width:210mm;min-height:297mm;position:relative;padding:14mm 16mm 18mm;break-after:page}section:last-child{break-after:auto}header,footer{display:flex;justify-content:space-between;letter-spacing:1.1px;color:#157067;font-size:8pt;border-top:2px solid #157067;padding-top:8px}footer{position:absolute;bottom:10mm;left:16mm;right:16mm;border-top:1px solid #abc2ba}h1{font:27pt/1.13 Georgia;margin:20px 0 12px}h2{font:17pt Georgia;color:#155d58;margin:18px 0 4px}p{margin:6px 0 12px}.lead{font:15pt/1.3 Georgia;color:#195951}aside{background:#f5e9ce;border-left:4px solid #c28738;padding:11px 15px;margin:13px 0}table{width:100%;border-collapse:collapse;font-size:10pt}td,th{text-align:left;padding:7px 6px;border-bottom:1px solid #cbd9d4;vertical-align:top}th{color:white;background:#163c42}td:first-child{font-weight:bold}small{display:block;color:#486568;font-size:9pt;line-height:1.4;margin:6px 0}a{color:#156462}svg{display:block;width:100%}svg text{font:13px Helvetica}strong{color:#155d58}@media print{body{background:white;-webkit-print-color-adjust:exact}}'''
html='<!doctype html><html><meta charset=utf-8><title>Project GIZA · The return route</title><style>'+style+'</style><body>'
def add(body):
 global html
 n=html.count('<section>')+1
 html+=f'<section><header><b>PROJECT GIZA &nbsp; / &nbsp; EXPEDITION L</b><span>T–012 &nbsp; • &nbsp; CONCEPT TEST</span></header>{body}<footer><span>HYPOTHESIS &nbsp; / &nbsp; NOT A HISTORICAL RECONSTRUCTION</span><span>0{n} / 03</span></footer></section>'
add('''<h1>What if the return trip lifted the next stone?</h1>
<p class=lead>Keep paths for access. Let workers who already climbed ride down as ballast. Use small timber rigs only where a stone needs to turn, tip or settle.</p>
<p>This alternative combines the Spiralists, Human Ballast and Timber Crane proposals without assuming that a single machine served every load. It competes with the simpler explanation that ordinary routes and levers were sufficient.</p>
<h2>Two systems, one handoff</h2>
<table><tr><th>1 &nbsp; Supply to the base</th><th>2 &nbsp; Construction on the pyramid</th></tr><tr><td>Quarry or port → receiving yard</td><td>Receiving yard → final bearing</td></tr><tr><td style="font-weight:normal">Measure extraction, shaping, barge or land haul, unloading, quality rejects, stock and delivery interval by material.</td><td>Measure access, elevation, empty returns, handoffs, setting, road closure and recovery of temporary equipment.</td></tr></table>
<aside><b>Boundary rule:</b> the base yard accepts each load once. Record identity, type, mass, dimensions, arrival time and orientation. A barge arrival does not count as placement. Never add the two systems’ calendar durations when they operate in parallel.</aside>
<h2>What the field evidence can support</h2>
<p>Local limestone, Tura casing stone and Aswan granite have different supply problems. Merer’s log documents waterborne deliveries to Khufu’s complex, not how stone rose up the monument. A nearby river does not supply pressure at roof height.</p>
<p>Donkey remains at Abydos support early pack transport. They do not place animals on Khufu’s courses. Test three cases: no animals; animals stop at the yard; pack traffic reaches working terraces. Compare water, tools and provisions delivered, turning space, footing, handlers and conflicts with returning teams.</p>
<h2>How to look for the pathways</h2>
<p>Distinguish cutting completed masonry from reserving strips as courses rise. The latter avoids removing work twice. Compare a temporary exterior ledge, an open recessed lane and a covered internal passage. Check for patterned infill, joints and wear at repeated turns, not a single suggestive void.</p>
<small>Sources: <a href="https://aeraweb.org/great-pyramid-quarry/">AERA quarry survey</a> · Tallet, <i>Journal de Merer</i>, MIFAO 136 (2017) · <a href="https://doi.org/10.1073/pnas.0709692105">Rossel et al., Abydos donkeys</a> · <a href="https://doi.org/10.1073/pnas.2202530119">Sheisha et al., waterways</a>.</small>''')
# Orthographic projection of the actual local B centerlines on the western face.
svg='<svg viewBox="0 0 680 268"><rect width="680" height="268" fill="#f4eddf"/><path d="M45 220 L192.5 32 H487.5 L635 220Z" fill="#dbb37d"/>'
for i in range(1,25):
 y=220-188*i/25;dx=147.5*i/25;svg+=f'<path d="M{45+dx} {y}H{635-dx}" stroke="#cfa269"/>'
for path in data['plan']:
 for a,b in zip(path,path[1:]):
  if a[0]<4 and b[0]<4 and abs(a[2]-b[2])>40:
   x=lambda z:340+(z-57.575)*590/230.3;y=lambda h:220-188*h/73.3
   svg+=f'<line x1="{x(a[2])}" y1="{y(a[1])}" x2="{x(b[2])}" y2="{y(b[1])}" stroke="#126d67" stroke-width="6"/>'
svg+='<path d="M340 220V32" stroke="#a13d25" stroke-width="7"/><text x="283" y="19" fill="#873728">Stone track</text>'
for t in data['cross']:
 if t['face']=='stone':
  y=220-188*t['height']/73.3;svg+=f'<circle cx="340" cy="{y}" r="6" stroke="#913716" stroke-width="2" fill="white"/><text x="355" y="{y+13}" fill="#51301f">{t["height"]:.1f} m</text>'
svg+='<text x="43" y="248" fill="#126d67">Green: recessed haul and service paths</text><text x="398" y="248" fill="#9a3a1f">Red: face track, viewed head-on</text></svg>'
add('''<h1>The tracks intersect eight times</h1><p class=lead>One pair of opposed tracks crosses four projected paths on each face. The design has to solve these crossings before it gets credit for extra capacity.</p>'''+svg+'''<small>Model geometry to 73.3 m. Projection, not a measured survey. The opposite face has four corresponding crossings. Heights are search windows for this layout only, not predicted archaeological discoveries.</small>
<h2>Can a service lane pass underneath?</h2>
<p>In our ideal envelope the face recedes 0.785 m per meter of rise. A 3.8 m horizontal recess with a 0.40 m bridge structure gives 2.02 m headroom at the center. For a hypothetical 2.2 m tall passage, only the inner <b>1.76 m</b> clears the rail plane. That misses a 2 m width test. Shifting the lane 0.5 m deeper locally yields <b>2.26 m</b> of clear width in this section.</p>
<p>That is only a cross-section test. The width is not a measured animal requirement. A full crossing needs approach gradients, lateral clearance, beam depth, deflection, guard margins and a protected return route. An alternative is to keep the track outside the masonry and bridge only the conflict zones.</p>
<h2>Let a simpler route win if it can</h2>
<p>Begin with temporary ledges or short ramps. Add a recessed path only if it avoids enough fill, waiting or congestion. Add a lift only if the path system cannot keep up. Do not credit the same corridor twice, once to loaded sleds and again to unobstructed returning crews.</p>
<small>Geometry: local T-006 four-start model at 7°, inspired by <a href="https://doi.org/10.1038/s40494-026-02405-x">Rosell Roig</a>. The rail crossing and offset are new experiments, not results of that study. A 7° lane is not Houdin’s roughly 7% internal grade.</small>''')
add('''<h1>When does the hybrid earn its complexity?</h1><p>Standard block, 2.5 t. Upper bounds at the 73.3 m working level, assuming ample supply, enough setting crews and no traffic interference. Eight minutes between departures per haul lane is a test input, not a measured rate.</p>
<table><tr><th>Configuration</th><th>Blocks per hour</th><th>What it demands</th></tr>
<tr><td>Four haul lanes</td><td>30.0</td><td>Returns and supplies must fit elsewhere or share.</td></tr>
<tr><td>Three haul + one service</td><td>22.5</td><td>Trades one haul lane for access.</td></tr>
<tr><td>Plus one ballast pair</td><td>28.2</td><td>Clear crossings and 341 returning riders/h.</td></tr>
<tr><td>Plus two ballast pairs</td><td>33.9</td><td>683 riders/h, two clear route pairs and no conflicts.</td></tr>
<tr><td>Two pairs, one setting hook</td><td>20.0</td><td>If every block occupies that hook for 3 minutes.</td></tr></table>
<p>At 48 returning haulers per standard ramp load, 22.5 loads/h could produce 1,080 downhill trips/h. Two lifts need 63% of those trips to match their maximum rate. At 50% eligible, the hybrid falls to 31.5 blocks/h; at 25%, 27.0. The workers’ ascent is paid once. No extra riders are generated by the assisted stones.</p>
<aside><b>Supply check:</b> if the yard receives only 20 blocks/h, all these otherwise feasible systems are capped at 20 in sustained operation. A stockpile can mask that temporarily.</aside>
<h2>The King’s Chamber is a different job</h2>
<p>Test the last of the nine beams over a 5.23 m opening near elevation 48.84 m. For our beam 8 geometry scenarios, 50.82–67.76 t, supporting only one end of a uniform beam still requires about <b>249–332 kN</b>. A small setting crane cannot be assumed to do that.</p>
<p>Compare sliding the beam at bearing height over temporary masonry, alternating end jacks and packing, and a short timber rig used only to steer. Test bearing contact, removal of the final support, worker exit and clearance for the next structural layer. These masses are sensitivity cases, not surveyed weights.</p>
<small><b>Limits:</b> guide μ 0.08, track μ 0.20, 60 × 70 kg riders, two 200 kg cars, 93.21 m travel, 0.35/0.50 m/s loaded/empty, 180 s handling. A cycle takes 10.55 min including empty return, not rider access delays. No evidence of the machine at Giza. Source: <a href="https://www.ronaldbirdsall.com/gizeh/petrie/c7.html">Petrie §§53, 64</a> and local EXP-004A. No inference of total construction years from these rates.</small>''')
(here/'brief.html').write_text(html+'</body></html>')
