"""Index prior work without treating a calculation as a field observation."""
from pathlib import Path
import json
ROOT=Path(__file__).resolve().parents[1]
ALL='ABCDEFGH'
NOTE='https://github.com/igmarinelli/project-giza/blob/main/docs/'
P='https://www.ronaldbirdsall.com/gizeh/petrie/'
PL=P+'c7.html';H='https://d1g9lvwdq3dcse.cloudfront.net/images/MFA-images/Giza/GizaImage/full/library/'
UP='https://web.archive.org/web/20100221010849/http://www.cheops.org/startpage/thefindings/thefindings.htm'
R='https://hal.science/hal-00319586/document'
rows=[
(R,'Raynaud et al. 2008, p. 18','reported observation','Natural rock is visible at the base on three faces. No western exposure reported is not absence of buried rock.',ALL),
(R,'Raynaud et al. 2008, p. 20','conditional estimate','The 600,000 m³ figure uses a reconstructed profile; do not subtract it as a measured minimum.',ALL),
(NOTE+'11-bedrock.md','Ch. 11, Fig. 19 hand trace','manual approximation','The 70 m contour encloses approximately 35% of the footprint on our trace. Registration to pavement unresolved.','ACGH'),
('https://aeraweb.org/great-pyramid-quarry/','AERA, quarry survey','reported observation','A southern limestone quarry has channels, sockets and a maximum depth near 30 m. This is not its average delivery elevation.',ALL),
(P+'photo/plate8.html','Petrie 1883, Plate VIII','transcription','203 NE course levels provisionally transcribed. Interior courses need not be level with a corner.','ABCDGH'),
(P+'c6.html','Petrie 1883, §26','reported observation','The reported mean casing joint at the sample is 0.020 in. Do not generalize this to all core blocks.',ALL),
(PL,'Petrie 1883, §§35–37','reported observation','The descending passage transitions from built fabric into rock; the subterranean spaces are cut into rock.','BCGH'),
(PL,'Petrie 1883, §40','calculation','1,307 inches gives a floor step station at about 33.20 m. This is not the chamber doorway.','CEGH'),
(PL,'Petrie 1883, §42','reported observation','Rough Queen’s Chamber floor masonry contrasts with nearby fine stonework.','ACGH'),
(PL,'Petrie 1883, §53','reported observation','Nine granite beams span the King’s Chamber. Measured breadths alone do not fix individual masses.',ALL),
(PL,'Petrie 1883, §64','calculation','King’s floor reference 1,692.8 inches ≈ 43.00 m above pavement; distinguish the ceiling near 48.84 m.',ALL),
(P+'photo/plate13.html','Petrie 1883, Plate XIII','transcription','Floor offset from mean wall base: 5.11 inches. Drawn deviations use a different scale than nominal wall lengths.','CDEGH'),
(PL,'Petrie 1883, §§62–63','reported observation','The underside of an upper granite beam can be dressed while its upper surface remains irregular.','ABCDEGH'),
(H+'maragioglio_piramidi_4tav.pdf#page=7','Maragioglio & Rinaldi 1965, Plate 6','interpretation','About 5.07 m of the lower junction opens into the gallery. Any temporary bridge still needs a support and clearance test.','CDEGH'),
('https://doi.org/10.1038/nature24647','Morishima et al. 2017, abstract','geophysical observation','A large void above the Grand Gallery has a minimum reported length of 30 m. Its use is unknown.','CEGH'),
('https://doi.org/10.1038/s41467-023-36351-0','Procureur et al. 2023, NFC fit','geophysical observation','North Face Corridor fit: 9.06 × 2.02 × 2.18 m. The chevron coordinate frame needs registration.','BCEGH'),
('https://doi.org/10.1038/s41598-025-91115-8','Scientific Reports 2025, abstract','geophysical observation','Three profiles around the chevrons combine multiple sensing techniques; not a whole-monument scan.','BCGH'),
('https://doi.org/10.4000/14fx6','Inside the Great Pyramid (2024), §3','reported coverage','High-definition scanning included the upper gallery and chambers. Registered data not in hand.',ALL),
('https://dspace.cuni.cz/handle/20.500.11956/216626','Monnier et al., pp. 103, 112','interpretation','Upper joint returns support investigation of temporary openings. Not a demonstrated haul corridor.','BCDEGH'),
('https://doi.org/10.1186/s40494-020-0356-9','Hemeda & Sonbol 2020, Tables 11–12','reported measurement','Five tested backing limestone samples: 12.14–15.16 MPa compressive strength. Not an allowable joint stress or granite strength.',ALL),
(PL,'Petrie 1883, §44','reported observation','Queen’s shaft mouths were covered by uncut wall stone. A finished-room air inlet cannot simply be assumed.','CFGH'),
(UP,'Upuaut general remarks','reported observation','Typical shaft arrangement described as grooved cover, floor and wedges. Not a verified inventory of concealed stones.','BCDEGH'),
(UP,'Upuaut additional measurements','disputed registration','Upper mouths reported at 78.43 m north and 77.55 m south. Course assignments conflict with earlier literature.','BCGH'),
('https://doi.org/10.1002/rob.21451','Djedi robotic exploration, abstract','reported observation','A robot ascended the Queen’s southern shaft and deployed a camera. Occupant access is not a premise.','CEFGH'),
('https://doi.org/10.1073/pnas.2202530119','Sheisha et al. 2022','bibliographic lead','Regional water access must be distinguished from navigability at a particular elevation. Not calibrated here.','AFGH'),
('https://doi.org/10.1103/PhysRevLett.112.175502','Fall et al. 2014','bibliographic lead','Wet-sand experiments warrant comparison; no ancient full-load coefficient transferred to the screen.','ABCFGH'),
('https://doi.org/10.1073/pnas.0709692105','Rossel et al. 2008','bibliographic lead','Evidence for pack animals elsewhere does not establish animal stone haulage at Khufu.','ABFGH')]
experiments=[('EXP-001','Ideal lift',ALL,'04-lift','Energy reference'),('EXP-002','Sliding haul',ALL,'05-haul','Force and work screen'),('EXP-003A','Hill volume','ACGH','11-bedrock','Bounds, not a terrain survey'),('EXP-003B','Synthetic density','BCGH','13-synthetic','Visibility of hidden fabric'),('EXP-003C','Bedrock grid / CAM-002','ACGH','15-twin','Sensitivity to exposure coordinates'),('EXP-004A','Granite beams / CAM-003',ALL,'16-beams','Heavy-load stress cases'),('EXP-005','Shaft registration','BCDEGH','21-shaft-blocks','Course alignment'),('EXP-005B','Four shaft profiles','BCDEGH','22-shaft-installation','Projected spans'),('EXP-005C','Conduit solids','BCDEGH','22-shaft-installation','Component geometry'),('EXP-005D','Installation order','BCDEGH','22-shaft-installation','Clearance exclusions'),('EXP-005E','Restraint','BCDEGH','22-shaft-installation','Force checks'),('EXP-006','Closure evidence triage','CEFGH','20-shafts','Evidence only; no functional conclusion'),('DT-001','Chamber survey',ALL,'18-walls','Geometry qualification pending'),('DT-002','Replay and assembly','BCDEGH','22-shaft-installation','Preview, not chronology')]
def build():
    ev=[dict(id=f'EVD-{i:03}',source=url,locator=loc,kind=kind,claim=claim,teams=list(teams),review='lead only' if kind=='bibliographic lead' else 'indexed; not independently certified') for i,(url,loc,kind,claim,teams) in enumerate(rows,1)]
    ex=[dict(id=i,name=n,teams=list(t),source=NOTE+chapter+'.md',purpose=p) for i,n,t,chapter,p in experiments]
    return ev,ex
if __name__=='__main__':
    ev,ex=build()
    for name,obj in [('research/evidence',ev),('competition/experiments',ex)]:
        (ROOT/(name+'.json')).write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n')
