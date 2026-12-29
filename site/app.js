{
const $ = i => document.getElementById(i), RAD = Math.PI / 180, SOLAR = 1361, DAY_H = 29.530589;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mod = (x, m) => ((x % m) + m) % m, wrap = l => mod(l + 180, 360) - 180;
const C = k => String(Math.round(k - 273.15)).replace('-', '−'), show = k => `${Math.round(k)} K`;

/* ---- places: every IAU-named feature except lettered satellite craters, largest first ---- */
let PLACES = [];
const KINDS = [["crater", "Craters", "Crater"], ["ridge", "Ridges", "Wrinkle ridge"], ["mountain", "Mountains", "Mountain or range"], ["valley", "Valleys", "Valley"], ["rille", "Rilles (long, narrow channels)", "Rille"], ["sea", "Seas (dark plains)", "Sea, a dark lava plain"], ["small", "Lakes, bays, marshes and plains", ""],
 ["edge", "Cliffs and headlands", ""], ["chain", "Crater chains", "Crater chain"], ["spot", "Spots you added", "Spot you added"]];
const GROUP = { lake: "small", bay: "small", marsh: "small", plain: "small", cliff: "edge", headland: "edge" }, SAY = { lake: "Lake, a small dark plain", bay: "Bay, the edge of a dark plain", marsh: "Marsh, a small dark plain", plain: "Plain", cliff: "Cliff", headland: "Headland" };
const kindOf = p => GROUP[p.kind] || p.kind, called = p => p.n === "Apollo" ? "Apollo crater" : p.n, ROUND = new Set(["crater", "sea", "lake", "bay", "marsh", "plain", "spot"]);
function csv(t) { const out = []; let row = [], v = "", q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c !== '"') v += c; else if (t[i + 1] === '"') { v += c; i++; } else q = false; } else if (c === '"') q = true; else if (c === ",") { row.push(v); v = ""; } else if (c === "\n") { row.push(v); out.push(row); row = []; v = ""; } else if (c !== "\r") v += c; } if (v || row.length) { row.push(v); out.push(row); } return out; }
/* ---- every soft landing: NASA NSSDC table of lunar artifacts (LRO positions where the craft has been imaged) ----
   name, lat, east lon, date (UTC), country, crewed, outcome note, sample {kg, FeO wt% measured in a lab, note} */
const NATION = { US: ["United States", "#4C84F0"], SU: ["Soviet Union", "#C9447E"], CN: ["China", "#C08A1A"], OT: ["India and Japan", "#17A89A"] };
const APPROX = "The craft has not been found in orbiter images, so this position is an old estimate.";
const SITES = [
 ["Luna 9",7.13,-64.37,"1966-02-03","SU",0,"First soft landing on the Moon. "+APPROX],
 ["Surveyor 1",-2.4745,-43.3398,"1966-06-02","US",0,""],
 ["Luna 13",18.87,-62.05,"1966-12-24","SU",0,APPROX],
 ["Surveyor 3",-3.0162,-23.418,"1967-04-20","US",0,"Apollo 12 landed close by in 1969."],
 ["Surveyor 5",1.4551,23.1943,"1967-09-11","US",0,""],["Surveyor 6",.4742,-1.4275,"1967-11-10","US",0,""],["Surveyor 7",-40.9812,-11.5127,"1968-01-10","US",0,""],
 ["Apollo 11",.67416,23.47314,"1969-07-20","US",1,"First people on the Moon.",{m:"21.6 kg",fe:15.8,n:"Dark mare basalt and soil."}],
 ["Apollo 12",-3.0128,-23.4219,"1969-11-19","US",1,"",{m:"34.3 kg",fe:16.5,n:"Mare basalt, plus glass in the soil linked to Copernicus crater."}],
 ["Luna 16",-.5137,56.3638,"1970-09-20","SU",0,"First robotic sample return.",{m:"101 g",fe:16.7,n:"Aluminum-rich mare basalt."}],
 ["Luna 17",38.23764,-35.00163,"1970-11-17","SU",0,"Carried the Lunokhod 1 rover."],
 ["Apollo 14",-3.64589,-17.47194,"1971-02-05","US",1,"",{m:"42.3 kg",fe:10.5,n:"Mostly breccias, rocks welded together by impacts, from the Fra Mauro Formation."}],
 ["Apollo 15",26.13239,3.6333,"1971-07-30","US",1,"",{m:"77.3 kg",fe:15.0,range:"11.5 to 20.4 across the stations",n:"Mare basalt, green volcanic glass and older crustal rock."}],
 ["Luna 20",3.7863,56.6242,"1972-02-21","SU",0,"",{m:"about 50 g",fe:7.5,n:"Highlands rock, rich in pale feldspar."}],
 ["Apollo 16",-8.9734,15.5011,"1972-04-21","US",1,"",{m:"95.7 kg",fe:5.5,n:"Highlands breccias and anorthosite, a pale crustal rock."}],
 ["Apollo 17",20.1911,30.7723,"1972-12-11","US",1,"Most recent people on the Moon.",{m:"110.5 kg",fe:16.6,range:"8.5 to 17.8 across the stations",n:"Mare basalt, orange volcanic glass and older crustal rock."}],
 ["Luna 21",25.9994,30.4076,"1973-01-15","SU",0,"Carried the Lunokhod 2 rover."],
 ["Luna 23",12.6667,62.1511,"1974-11-06","SU",0,"Damaged on landing. No sample came back."],
 ["Luna 24",12.7142,62.2129,"1976-08-18","SU",0,"",{m:"170 g",fe:19.5,n:"Mare basalt very low in titanium."}],
 ["Chang'e 3",44.1214,-19.5117,"2013-12-14","CN",0,"Carried the Yutu rover."],
 ["Chang'e 4",-45.4561,177.5885,"2019-01-03","CN",0,"First landing on the far side. Carried the Yutu-2 rover."],
 ["Chang'e 5",43.0576,-51.9161,"2020-12-01","CN",0,"",{m:"1,731 g",fe:22.5,n:"Mare basalt about 2.0 billion years old.",src:["Li et al. 2022","https://pmc.ncbi.nlm.nih.gov/articles/PMC8974359/"]}],
 ["Chandrayaan-3",-69.3741,32.32,"2023-08-23","OT",0,"India. Carried the Pragyan rover."],
 ["SLIM",-13.316,25.251,"2024-01-19","OT",0,"Japan. Landed tipped onto its nose."],
 ["Odysseus (IM-1)",-80.13,1.44,"2024-02-22","US",0,"Intuitive Machines. Broke a leg and came to rest tilted."],
 ["Chang'e 6",-41.6385,-153.9852,"2024-06-01","CN",0,"First samples from the far side.",{m:"1,935 g",fe:17.2,n:"Low-titanium basalt about 2.8 billion years old, mixed with older crustal material.",src:["Li et al. 2024","https://pmc.ncbi.nlm.nih.gov/articles/PMC11495410/"]}],
 ["Blue Ghost 1",18.562,61.81,"2025-03-02","US",0,"Firefly Aerospace."],
 ["Athena (IM-2)",-84.7906,29.1957,"2025-03-06","US",0,"Intuitive Machines. Tipped onto its side, which ended the mission early."]
].map(([n, lat, lon, date, by, crew, note, smp]) => ({ n, lat, lon, date, by, crew, note, smp, approx: note.includes(APPROX) }));
const LAB = ["Gillis et al. 2004", "https://epsc.wustl.edu/~rlk/papers/gillis_et_al_2004_gca.pdf"], day = d => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
/* ---- simulants: published bulk chemistry, wt% ---- */
const SIMS = [
 {n:"LHS-1", kind:"highlands simulant", feo:3.20, ti:.63, al:26.29, src:"Exolith Lab data sheet, Dec 2023"},
 {n:"NU-LHT", kind:"highlands simulant", feo:5.08, ti:.115, al:21.55, src:"Schrader et al. 2008, via NASA ARES"},
 {n:"JSC-1A", kind:"low-titanium mare simulant", feo:10.4, ti:1.59, al:15.02, src:"McKay et al. 1994, via NASA ARES; all iron counted as FeO"},
 {n:"LMS-1", kind:"mare simulant", feo:8.79, ti:2.70, al:12.40, src:"Exolith Lab data sheet, Dec 2023"}];
const PD = "Public domain (NASA PDS)", SRC = [
 ["Photo","LROC Wide Angle Camera color mosaic, in the CGI Moon Kit. Credit: NASA's Scientific Visualization Studio; NASA/GSFC/Arizona State University","https://svs.gsfc.nasa.gov/4720","4,096 px wide, about 2.7 km per pixel. Gives the color. Tuned for looks, not for measurement","NASA media: generally no US copyright; credit NASA, imply no endorsement"],
 ["Close-up photo","LROC Wide Angle Camera global morphology mosaic, 100 m, June 2013. Wagner, Speyerer, Robinson and the LROC Team 2015, Arizona State University, hosted by USGS","https://astrogeology.usgs.gov/search/map/moon_lro_lroc_wac_global_morphology_mosaic_100m","667 m per pixel everywhere, and the full 100 m at landing sites and well-studied places. Black and white; we add the color from the photo above and even out the brightness","Public domain; cite the authors"],
 ["Apollo close-ups","LRO Narrow Angle Camera: low-pass photos M175124932R, M168353795R, M168319885L, M175252641R, M175179080L and M168000580R, and photo maps of each site. NASA/GSFC/Arizona State University","https://data.lroc.im-ldi.com/lroc/view_lroc/LRO-L-LROC-2-EDR-V1.0/M175124932RE","The innermost 1 km. Each pixel covers about 25 cm across the flight path and 56 cm along it. Around that, photo maps at 0.5 to 1.2 m per pixel. We matched the low-pass photos to the maps feature by feature, to within about 1 m, and evened out the brightness","Public domain (NASA PDS)"],
 ["Close-ups where robots drove","LRO Narrow Angle Camera photo maps of Luna 17, Luna 21, Chang'e 3, Chang'e 4 and Chandrayaan-3. NASA/GSFC/Arizona State University","https://data.lroc.im-ldi.com/lroc/view_rdr/NAC_DTM_CHANGE4","1 to 1.6 m per pixel in the middle 4 km, and 7.5 m around that. Moved so that the lander sits at its listed position, except Luna 21, where we could not pick it out for certain","Public domain (NASA PDS)"],
 ["Footpaths, Apollo 11, 12 and 14","LROC mission shapefiles: Gonzales et al. 2019, Lunar and Planetary Science Conference 50, 3089. NASA/GSFC/Arizona State University","https://data.lroc.im-ldi.com/lroc/view_rdr/SHAPEFILE_APOLLO_11","Rebuilt from film, photos, the radio log and orbiter photos, with a time and a note for every position. We put names in place of job titles and spelled out abbreviations","Public domain (NASA PDS)"],
 ["Drives, Apollo 17","Haase et al. 2019, Earth and Space Science 6, 59–95. Hosted by USGS","https://astrogeology.usgs.gov/search/map/moon_apollo_17_lroc_nac_landing_site_orthomosaic_50cm","Three drives and nine stops, placed from the lander","Free to use; cite the authors"],
 ["Drives, Apollo 15 and 16","Mission maps and station photos in the Apollo soil mechanics archives, NASA PDS Geosciences Node","https://pds-geosciences.wustl.edu/lunar/urn-nasa-pds-a15lsrp_soil_mechanics/document/","We traced the routes and copied no maps. Known places on the maps fell within 10 to 50 m of where the photos show them, and we then bent the lines to fit","Public domain (NASA PDS)"],
 ["Yutu's path","Ling et al. 2015, Nature Communications 6, 8880, figure 1d","https://doi.org/10.1038/ncomms9880","Traced by us. Our line measures 121 m against a published 115 m","CC BY 4.0"],
 ["Yutu-2's path","Roncoroni et al. 2024, Scientific Data 11, 118","https://doi.org/10.6084/m9.figshare.23723925","Rover positions from January 2019 to March 2023. We evened out steps of a few centimeters","No license stated on the file. Private use only until the authors agree"],
 ["Lunokhod 2's route","Karachevtseva et al. 2017, Icarus 283, 104–121","https://doi.org/10.1016/j.icarus.2016.05.021","21 dated places and four overnight stops, good to about 2 m. We drew the straight lines between them. Length from the same paper","Copyrighted paper; we use only positions, dates and length"],
 ["Mission briefings","Orloff 2000, Apollo by the Numbers, NASA SP-4029, and the Apollo 15, 16 and 17 mission reports","https://ntrs.nasa.gov/citations/20010008244","Stop times, time on the Moon, time outside and sample weights","Public domain (NASA)"],
 ["Mission logs","Apollo Lunar Surface Journal, edited by Eric M. Jones and Ken Glover","https://apollojournals.org/alsj/main.html","We checked our summaries against it, quote a few of the astronauts' words and link to each page","Commentary is copyrighted; we link to it and copy none of it"],
 ["Rover stopping places","Coordinates of Lunar Anthropogenic Targets, LROC, July 2016. Wagner et al. 2017, Icarus 283, 92–103","https://lroc.im-ldi.com/images/938","Lander, parked rover and equipment positions, good to 0.5 to 13 m","NASA-funded; positions only"],
 ["Photo around Apollo 11, 12, 14 and 15","Kaguya Terrain Camera, hosted by USGS. ©JAXA/SELENE","https://stac.astrogeology.usgs.gov/docs/data/moon/kaguyatc","4 to 10 m per pixel, out to about 15 km from the lander. Lined up with NASA's 100 m photo to within about 40 m","Free to use with credit to JAXA/SELENE"],
 ["Height, slope","LRO Lunar Orbiter Laser Altimeter (LOLA) gridded map LDEM_16, version 3.1. D. E. Smith and the LOLA team, NASA/GSFC and MIT","https://imbrium.mit.edu/DATA/LOLA_GDR/CYLINDRICAL/IMG/","About 1.9 km source grid, and 240, 80 and 40 m grids for shading above 60° latitude. Zero is a sphere of 1,737.4 km radius",PD],
 ["Temperature","LRO Diviner Global Cumulative Product, bolometric temperature. Williams et al. 2017, Icarus 283, 300–325","https://doi.org/10.1016/j.icarus.2016.08.012","Half-degree cells, quarter-hour local time averaged to one hour, July 2009 to April 2015",PD],
 ["Iron map","Lunar Prospector gamma-ray spectrometer, half-degree FeO. Lawrence et al. 2002","https://pds-geosciences.wustl.edu/missions/lunarp/reduced_special.html","Half-degree cells, no uncertainty given. The archive says this is a special product, not peer reviewed as an archive","Free to download from NASA PDS; cite the authors"],
 ["Iron, titanium, aluminum","Lunar Prospector gamma-ray and neutron abundances, version 1. Prettyman et al. 2006","https://pds-geosciences.wustl.edu/missions/lunarp/grs_elem_abundance.html","The instrument sees areas about 150 km across. One-sigma uncertainty given",PD],
 ["Simulants","Exolith Lab data sheets; NASA ARES simulant pages","https://ares.jsc.nasa.gov/projects/simulants/","Bulk chemistry only","Facts cited to their publisher"],
 ["Temperature from China","Chang'e-2 microwave radiometer, 37 GHz map. Processed for the NASA PDS by St. Clair, Brown, Feng, Million and Siegler from data released by CNSA and NAOC, China","https://pds-geosciences.wustl.edu/missions/chang'e/index.htm","Two-hour averages from October 2010 to June 2011, shown in half-degree cells. Senses heat from below the surface. 75° N to 75° S",PD],
 ["Iron from Japan","Kaguya Multiband Imager FeO map. Lemelin et al. 2016, hosted by USGS. ©JAXA/SELENE","https://astrogeology.usgs.gov/search/map/kaguya_lunar_multiband_imager_mi_derived_feo_weight_percent_50n50s_512ppd_59mpp","Calculated from the color of the surface. We take the median of about 1,000 pixels per half-degree cell. Faulty camera strips (0.5% of cells) are filled from the cells beside them. 50° N to 50° S","Free to use with credit to JAXA, including commercially"],
 ["Minerals","Kaguya Multiband Imager mineral maps. Lemelin et al. 2015, 2016 and 2019, hosted by USGS. ©JAXA/SELENE","https://astrogeology.usgs.gov/search/map/moon_selene_kaguya_mi_derived_submicroscopic_metallic_iron_mosaic_59m","Calculated from the color of the surface, half-degree cells, 50° N to 50° S. We fill narrow strips that jump away from the ground beside them, about 5% of the feldspar map, and blend each cell with its neighbors","Free to use with credit to JAXA, including commercially"],
 ["Rock chemistry from China","Zhang et al. 2023, Icarus 115505. China University of Geosciences and Wuhan University","https://doi.org/10.1016/j.icarus.2023.115505","Five oxides worked out from Kaguya photos (©JAXA/SELENE) and returned samples, including Chang'e 5's. We take the median of 512 pixels per half-degree cell. 65° N to 65° S","CC BY 4.0"],
 ["Below the surface","Chang'e-2 microwave radiometer at 3, 7.8, 19.35 and 37 GHz. Processed for the NASA PDS by St. Clair, Brown, Feng, Million and Siegler from data released by CNSA and NAOC, China","https://pds-geosciences.wustl.edu/missions/chang'e/index.htm","One-degree averages from 12:00 to 14:00 and from 4:00 to 6:00 local time",PD],
 ["Water","Moon Mineralogy Mapper, NASA's instrument on ISRO's Chandrayaan-1. Li et al. 2023, Nature Astronomy, hosted by USGS","https://astrogeology.usgs.gov/search/map/lunar_m3_water_map_pds4_archive","The median of up to six maps made at different points in the Moon's orbit, half-degree cells, near side, 80° N to 80° S. Stated uncertainty 20%","NASA PDS archive with no access limits; cite the authors"],
 ["Aluminum and magnesium from India","CLASS X-ray spectrometer on ISRO's Chandrayaan-2. Maps by Paidi, Kanjilal and Maji, 2026","https://zenodo.org/records/25574239","Two-degree cells. The amounts read higher than returned samples, so we show only the order","MIT license"],
 ["Aluminum, magnesium and thorium from Japan","Kaguya gamma-ray spectrometer, map version 1.0. ISAS/JAXA","https://data.darts.isas.jaxa.jp/pub/pds3/sln-l-grs-5-gamma-ray-map-v1.0/","Preliminary counts, not corrected for background, so we show only the order. Aluminum and magnesium come in blocks hundreds of kilometers wide","Free to use with credit to ISAS/JAXA"],
 ["Magnetic field","Surface vector map from Kaguya and Lunar Prospector. Tsunakawa et al. 2015; coefficients by Park and Garrick-Bethell","https://zenodo.org/records/13352680","Total strength at the surface in half-degree cells","CC BY 4.0"],
 ["Magnetic field from South Korea","Danuri (KPLO) magnetometer. Kim, Lee and von Frese","https://doi.org/10.6084/m9.figshare.28031462.v2","Five areas, about 100 km up, averaged in one-degree cells after the authors removed the background","No license stated. Private use only until the authors agree"],
 ["Sun and shadow at the poles","LOLA illumination and permanent shadow maps. Mazarico et al. 2011, Icarus 211, 1066–1081. NASA/GSFC and MIT","https://imbrium.mit.edu/EXTRAS/ILLUMINATION/","Worked out from LOLA heights at 240 m per pixel, shown at 480 m. Average over many years",PD],
 ["Boulders and soil","LRO Diviner rock abundance and soil temperature. Bandfield et al. 2011, Journal of Geophysical Research 116, E00H02","https://doi.org/10.1029/2011JE003866","Worked out from heat at night. Boulders in eighth-degree cells and soil in half-degree cells, 60° N to 60° S",PD],
 ["Geologic map","Unified Geologic Map of the Moon, 1:5M. Fortezzo, Spudis and Harrel 2020, USGS","https://astrogeology.usgs.gov/search/map/unified_geologic_map_of_the_moon_1_5m_2020","Eighth-degree cells. The 49 units are theirs and the seven groups are ours","Free to use (CC0); cite the authors"],
 ["Gravity","GRAIL field GRGM1200A, NASA/GSFC. Method: Lemoine et al. 2014, Geophysical Research Letters 41, 3382–3389","https://pds-geosciences.wustl.edu/missions/grail/default.htm","Bouguer and free-air maps, half-degree cells in steps of 10 mGal",PD],
 ["Crust thickness","GRAIL Crustal Thickness Archive. Wieczorek et al. 2013, Science 339, 671–675","https://zenodo.org/records/997347","The lowest and highest of four models at each spot. Averages 34 to 43 km","BSD 3-Clause"],
 ["Moonquakes","Nakamura et al. 1979 (shallow) and Nakamura 2005 (deep), from the Apollo seismic event catalog, NASA PDS","https://pds-geosciences.wustl.edu/missions/apollo/seismic_event_catalog.htm","27 shallow quakes and 106 deep places, heard by Apollo's four detectors until 1977",PD],
 ["Radar","Mini-RF global mosaic, 12.6 cm circular polarization ratio. NASA, Johns Hopkins APL","https://pds-geosciences.wustl.edu/missions/lro/mrf.htm","Quarter-degree cells. About a quarter of the map is gaps between strips",PD],
 ["Radar from India","DFSAR on ISRO's Chandrayaan-2, 24 cm waves, around Cabeus crater. Maps by S. Bhiravarasu, 2025","https://zenodo.org/records/15737532","Averaged from 25 m to 1 km. It lines up with NASA's radar to about 2 km, but the ratios don't follow each other","CC BY 4.0"],
 ["Radiation in orbit","CRaTER on NASA's LRO. Data by M. Looper","https://zenodo.org/records/22883077","Cosmic-ray dose in silicon, half a year at a time, 2009 to 2026. We added up the energy spectra and set the scale from the first value in the authors' figure 4. Our peak matches theirs","CC BY 4.0"],
 ["Radiation on the ground","Zhang et al. 2020, Science Advances 6, eaaz1334. LND on China's Chang'e 4","https://doi.org/10.1126/sciadv.aaz1334","1,369 microsieverts a day in January and February 2019. The only surface measurement so far","CC BY-NC 4.0; we use only the numbers"],
 ["Solar storms from India","CLASS on ISRO's Chandrayaan-2, catalog of solar particle events","https://zenodo.org/records/20751435","The 40 events the authors rate as high confidence, September 2020 to September 2025","CC BY 4.0"],
 ["Close-up of Chandrayaan-3 from India","OHRC on ISRO's Chandrayaan-2. ©ISRO. Shared by R. Sinha","https://doi.org/10.6084/m9.figshare.24762141","28 cm per pixel, taken before the landing. We lined it up with NASA's photo by its shadows, a move of about 20 m","No license stated. Private use only until ISRO agrees"],
 ["Pragyan's photos","Navigation cameras on ISRO's Pragyan rover. ©ISRO. Shared by R. Sinha","https://doi.org/10.6084/m9.figshare.24762162","Seven of 19 photos, August and September 2023","No license stated. Private use only until ISRO agrees"],
 ["Readings at Chandrayaan-3","ISRO; Mathew et al. 2025, Scientific Reports; Vadawale et al. 2024, Nature","https://doi.org/10.1038/s41598-025-91866-4","Soil heat, packing, charge and chemistry, measured by the lander and rover","Facts cited to their publisher"],
 ["Soil packing","Mitchell et al. 1974, Apollo soil mechanics experiment S-200, NASA","https://ntrs.nasa.gov/citations/19740019219","Core tubes from Apollo 15, 16 and 17: 1.58 g/cm³ from 0 to 30 cm deep and 1.74 from 30 to 60 cm. We use it as a typical value everywhere except Chandrayaan-3","Public domain (NASA)"],
 ["Close-up of Cabeus B from South Korea","ShadowCam, on South Korea's Danuri orbiter. Collins et al. 2026, Remote Sensing 18, 525, doi 10.3390/rs18030525. NASA/ASU","https://pds.shadowcam.im-ldi.com/derived/cmosaic/cabeusb01/","6 km of the 5 m controlled mosaic, at 10 am local lunar time on 2 and 3 September 2023. Tied to LOLA heights. Shadows lit by nearby slopes show detail","Public domain (NASA PDS); cite the authors"],
 ["Photos from Europe","AMIE camera on ESA's SMART-1. ESA/SPACE-X, Space Exploration Institute","https://sci.esa.int/web/smart-1","Links to ESA's own pages for 17 places. We copy no photos","©ESA; linked only"],
 ["Published studies","OpenAlex, an open catalog of research papers, read on December 25, 2026","https://openalex.org/","Listed only when the title names the place, so some studies are missing. Citation counts change over time","Free to use (CC0)"],
 ["Moon landings","NASA NSSDC, Location of Objects on the Moon","https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_artifact_impacts.html","28 soft landings through December 2026. Most positions come from LRO images. Crashes are left out","NASA: generally no US copyright; credit NASA"],
 ["Returned samples","Soil iron: Gillis et al. 2004 (Apollo, Luna); Li et al. 2022 and 2024 (Chang'e 5 and 6). Rock types: Lunar Sample Compendium; Basilevsky. Masses: National Academies 2019","https://epsc.wustl.edu/~rlk/papers/gillis_et_al_2004_gca.pdf","Lab measurements of soil brought back to Earth. Ages: Nature 2021 and 2024","Facts cited to their authors"],
 ["Place names","IAU / USGS Gazetteer of Planetary Nomenclature","https://planetarynames.wr.usgs.gov/","2,016 named features. The 7,000 or so lettered craters, such as Tycho A, are left out","Public domain (USGS)"]];
for (const [a, b, u, d, t] of SRC) { const r = $("src").tBodies[0].insertRow(); r.insertCell().textContent = a; const l = document.createElement("a"); l.href = u; l.textContent = b; r.insertCell().append(l); r.insertCell().textContent = d; r.insertCell().textContent = t; }

/* ---- lossless grid reader: a canvas can alter pixel values, so read PNG samples directly ---- */
async function grid(url) {
  const res = await fetch(url); if (!res.ok) throw Error(url + " " + res.status);
  const buf = await res.arrayBuffer(), v = new DataView(buf); let p = 8, w, h, bytes; const parts = [];
  while (p < buf.byteLength) { const n = v.getUint32(p), t = String.fromCharCode(...new Uint8Array(buf, p + 4, 4));
    if (t === "IHDR") { w = v.getUint32(p + 8); h = v.getUint32(p + 12); bytes = v.getUint8(p + 16) / 8; if (v.getUint8(p + 17)) throw Error("expected gray " + url); }
    if (t === "IDAT") parts.push(new Uint8Array(buf, p + 8, n)); p += n + 12; }
  const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
  const row = w * bytes, out = bytes === 2 ? new Uint16Array(w * h) : new Uint8Array(w * h); let prev = new Uint8Array(row), cur = new Uint8Array(row);
  for (let y = 0, q = 0; y < h; y++) { const f = raw[q++];
    for (let x = 0; x < row; x++) { const a = x >= bytes ? cur[x - bytes] : 0, b = prev[x]; let e = 0;
      if (f === 1) e = a; else if (f === 2) e = b; else if (f === 3) e = (a + b) >> 1;
      else if (f === 4) { const c = x >= bytes ? prev[x - bytes] : 0, pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); e = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[x] = raw[q++] + e; }
    if (bytes === 2) for (let x = 0; x < w; x++) out[y * w + x] = cur[2 * x] << 8 | cur[2 * x + 1]; else out.set(cur, y * w);
    [prev, cur] = [cur, prev]; }
  return { w, h, d: out };
}
const cell = (g, lat, lon, rows = g.h) => Math.min(rows - 1, Math.floor((90 - lat) / 180 * rows)) * g.w + Math.min(g.w - 1, Math.floor((lon + 180) / 360 * g.w));
const at = (g, lat, lon) => g.d[cell(g, lat, lon)];

/* ---- state ---- */
const G = {}, S = { lat: .67416, lon: 23.47314, site: null, place: null, hover: null, sub: 23.47, layer: null, cam: { lat: 8, lon: 12, d: 3.4 }, on: { photo: true, sun: false, relief: true, names: true, sites: true, trail: true, quakes: false }, open: new Set(), lim: { lo: 100, hi: 400 } };
try { const l = JSON.parse(localStorage.moonLim || "0"); if (l && isFinite(l.lo) && isFinite(l.hi)) S.lim = l; } catch {}
const hourAt = lon => mod(12 + (lon - S.sub) / 15, 24);
function tempAt(lat, lon, h) { const g = G.temp; if (!g) return null; const i = cell(g, lat, lon, 360), a = Math.floor(h) % 24, f = h - Math.floor(h), n = 360 * 720; const x = g.d[a * n + i], y = g.d[(a + 1) % 24 * n + i]; return x && y ? (x * (1 - f) + y * f) / 10 : null; }

/* ---- globe ---- */
const vert = `varying vec2 vu;varying vec3 vp;void main(){vu=uv;vp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const frag = `precision highp float;varying vec2 vu;varying vec3 vp;uniform sampler2D tC,tR,tD;uniform sampler2D tX,tPx,tPy;uniform vec4 box;uniform vec3 pbox;uniform float xOn,pS;uniform float photo,relief,data,sunOn;uniform vec3 sun,eye;uniform sampler2D tS,tK;uniform float pol;
void main(){vec3 n=normalize(vp);vec3 e=normalize(vec3(-n.z,0.,n.x)*-1.);if(abs(n.y)>.9999)e=vec3(0.,0.,-1.);vec3 no=cross(n,e);no*=sign(no.y+1e-6);
vec3 b=texture2D(tC,vu).rgb;float l=max(dot(b,vec3(.299,.587,.114)),.03),xa=0.,xl=l;
if(xOn>.5){vec2 q=vec2(fract(atan(-n.z,n.x)/6.2831853+.5-box.x)/box.z,(asin(clamp(n.y,-1.,1.))/3.14159265+.5-box.y)/box.w);
if(q.x<1.&&q.y>0.&&q.y<1.){vec4 t=texture2D(tX,q);vec2 e=min(q,1.-q);if(box.z>.999)e.x=1.;xl=t.r;xa=t.a*photo*smoothstep(0.,.04,min(e.x,e.y))*(1.-smoothstep(.94,.966,abs(n.y)));}}
vec2 g=(texture2D(tR,vu).rg*255.-128.)/254.*relief*(1.-xa);vec3 m=normalize(n-1.6*(g.x*e+g.y*no));
if(n.y*pS>.883){vec2 P=2.*vec2(-n.z,-pS*n.x)/(1.+abs(n.y)),q=(P-pbox.xy)/pbox.z,e2=min(q,1.-q);
if(min(e2.x,e2.y)>0.){vec4 a=texture2D(tPx,q);vec2 h=(vec2(a.r,texture2D(tPy,q).r)*255.-128.)/63.5/(1.+abs(n.y));vec3 k=n+vec3(0.,pS,0.);
vec3 mp=normalize(n-1.4*relief*(h.x*normalize(vec3(0.,0.,-1.)-.5*P.x*k)+h.y*normalize(vec3(-pS,0.,0.)-.5*P.y*k)));
m=normalize(mix(m,mp,a.a*(1.-xa)*smoothstep(.883,.899,n.y*pS)*smoothstep(0.,.02,min(e2.x,e2.y))));}}
vec3 c=mix(vec3(.42),mix(b,b/l*xl,xa),photo);c*=1.-.2*smoothstep(.94,.966,n.y*pS);
vec3 up=vec3(0.,1.,0.);vec3 f=normalize(eye);vec3 r=normalize(cross(up,f)+vec3(1e-5));vec3 L=normalize(f*1.3-r*.8+cross(f,r)*.7);
float head=max(dot(m,L),0.);float sh=mix(mix(1.15*head+.12,.97,xa),1.25*max(dot(m,sun),0.)*smoothstep(-.06,.05,dot(n,sun))+.05,sunOn*(1.-data));
vec4 d=texture2D(tD,vu);if(pol>.5){vec2 P=2.*vec2(-n.z,-sign(n.y)*n.x)/(1.+abs(n.y))*1.88520+.5;d=vec4(0.);if(abs(n.y)>.96593)d=texture2D(tK,vec2((texture2D(tS,vec2((P.x+step(n.y,0.))*.5,P.y)).r*255.+.5)/256.,.5));}
vec3 o=c*sh;if(data>.5){float k=.62+.5*head;vec3 q=d.rgb*k*mix(1.,clamp(xl/l,.35,1.35)*.9,xa);float s=dot(n,sun);if(sunOn>.5)q=mix(vec3(1.),q,smoothstep(0.,.008,abs(s)));o=mix(c*.3*sh,q,d.a);}
gl_FragColor=vec4(o,1.);}`;
const PANEL = 262; let R, scene, cam, mat, dataTex, queued = false;
const vec = (lat, lon) => new THREE.Vector3(Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.sin(lat * RAD), -Math.cos(lat * RAD) * Math.sin(lon * RAD));
const W = 720, H = 360, px = new Uint8Array(W * H * 4);
function initGL() {
  R = new THREE.WebGLRenderer({ canvas: $("gl"), antialias: true, alpha: true }); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.setPixelRatio(Math.min(devicePixelRatio, 2));
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(38, 1, .01, 50);
  dataTex = new THREE.DataTexture(px, W, H); dataTex.wrapS = THREE.RepeatWrapping; dataTex.magFilter = dataTex.minFilter = THREE.LinearFilter;
  const flat = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); flat.needsUpdate = true;
  mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { tC: { value: flat }, tR: { value: flat }, tD: { value: dataTex }, tX: { value: null }, box: { value: new THREE.Vector4(0, 0, 1, 1) }, xOn: { value: 0 }, tPx: { value: null }, tPy: { value: null }, pbox: { value: new THREE.Vector3(0, 0, 1) }, pS: { value: 0 }, photo: { value: 1 }, relief: { value: 1 }, data: { value: 0 }, sunOn: { value: 0 }, sun: { value: new THREE.Vector3(1, 0, 0) }, eye: { value: new THREE.Vector3() }, tS: { value: null }, tK: { value: null }, pol: { value: 0 } } });
  for (const [o, name] of [[X, "tX"], [Q[0], "tPx"], [Q[1], "tPy"]]) { o.tex = new THREE.CanvasTexture(o.c); o.tex.generateMipmaps = false; o.tex.minFilter = THREE.LinearFilter; mat.uniforms[name].value = o.tex; }
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 192, 96), mat));
}
const tex = u => new Promise((ok, no) => new THREE.TextureLoader().load(u, t => { t.wrapS = THREE.RepeatWrapping; t.anisotropy = R.capabilities.getMaxAnisotropy(); ok(t); }, undefined, () => no(Error(u))));
const pool = Array.from({ length: 34 }, () => { const s = document.createElement("span"); s.hidden = true; $("names").append(s); return s; });
for (const s of SITES) { s.v = window.THREE ? vec(s.lat, s.lon) : null; s.el = document.createElement("i"); s.el.className = "mk" + (s.crew ? " crew" : "") + (s.approx ? " approx" : ""); s.el.style.setProperty("--c", NATION[s.by][1]); s.lb = document.createElement("span"); s.lb.className = "ml"; s.lb.textContent = s.n; $("names").append(s.el, s.lb); }
S.site = SITES.find(s => s.n === "Apollo 11");
const byPick = [...SITES].sort((a, b) => b.crew - a.crew);
function siteAt(x, y) { if (!S.on.sites) return null; let best = null, d = 13; for (const s of byPick) if (s.xy) { const e = Math.hypot(s.xy[0] - x, s.xy[1] - y); if (e < d - .5) { d = e; best = s; } } return best; }
/* ---- close-up photo: tiles from the 100 m mosaic, drawn into one texture around the middle of the view ---- */
const X = { c: document.createElement("canvas"), got: new Map(), b: new Set(), key: "", timer: 0 }; X.c.width = X.c.height = 2048;
// The poles use height shading in a flat polar map instead: one canvas for the gradient to the right, one for the gradient up.
const Q = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = c.height = 2048; return { c }; }), POLE = [[960, 1940, 1, 0], [240, 7760, 4, 28], [80, 7600, 4, 110], [40, 7584, 4, 330]]; let poleKey = "", poleM = 0;
function poleup() {
  const u = mat.uniforms, { lat, lon } = S.cam, s = Math.sign(lat), want = density(), span0 = Math.min(2048, Math.max($("gl").clientWidth, $("gl").clientHeight) * R.getPixelRatio() * 1.35) / want * RAD;
  if (!S.on.relief || Math.abs(lat) < 50 && (want < 20 || Math.abs(lat) + span0 / RAD / 2 < 64)) { poleM = 0; if (u.pS.value) { u.pS.value = 0; poleKey = ""; draw(); } return; }
  const all = 7760 * .24 / 1737.4, span = Math.min(all, span0 * 1.05), rho = 2 * Math.tan((90 - Math.abs(lat)) * RAD / 2), mid = v => clamp(v, -(all - span) / 2, (all - span) / 2), x0 = mid(rho * Math.sin(lon * RAD)) - span / 2, y0 = mid(-s * rho * Math.cos(lon * RAD)) - span / 2;
  const need = []; for (const [m, n, k, from] of POLE) if (want > from) { const half = n * m / 2 / 1737400, t = 2 * half / k; for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { const l = b * t - half, top = half - a * t; if (l < x0 + span && l + t > x0 && top > y0 && top - t < y0 + span) need.push([`p/${s < 0 ? "s" : "n"}${m}_${a}_${b}`, l, top, t, m]); } }
  const ready = need.filter(t => tile(t[0]).ok), key = [s, x0, y0, span, ...ready.map(t => t[0])].join(); if (key === poleKey) return; if (!ready.length) return; poleKey = key; poleM = ready.at(-1)[4];
  Q.forEach((o, i) => { const g = o.c.getContext("2d"); g.clearRect(0, 0, 2048, 2048); g.imageSmoothingQuality = "high"; for (const [n, l, top, t] of ready) { const im = tile(n), w = im.height, a = Math.floor((l - x0) / span * 2048), b = Math.ceil((l + t - x0) / span * 2048), c = Math.floor((y0 + span - top) / span * 2048), d = Math.ceil((y0 + span - top + t) / span * 2048); g.drawImage(im, i * w, 0, w, w, a, c, b - a, d - c); } o.tex.needsUpdate = true; });
  u.pbox.value.set(x0, y0, span); u.pS.value = s; draw();
}
function tile(n) { let t = X.got.get(n); if (!t) { t = new Image(); t.onload = () => { t.ok = true; later(60); }; t.src = `tiles/${n}.webp`; X.got.set(n, t); if (X.got.size > 60) X.got.delete(X.got.keys().next().value); } return t; }
function later(ms) { clearTimeout(X.timer); X.timer = setTimeout(() => { warm(); poleup(); closeup(); }, ms); }
function density() { return $("gl").clientHeight / 2 / Math.tan(cam.fov / 2 * RAD) / (S.cam.d - 1) * RAD * R.getPixelRatio(); } // screen pixels per degree at the middle of the view
function closeup() {
  const c = $("gl"), want = Math.min(density(), 303), u = mat.uniforms; if (want < 20 || !S.on.photo || Math.abs(S.cam.lat) - 1013 / want > 75) { if (u.xOn.value) { u.xOn.value = 0; X.key = ""; draw(); } return scale(); }
  const size = Math.min(2048, Math.max(c.clientWidth, c.clientHeight) * R.getPixelRatio() * 1.35), dLat = Math.min(180, size / want), { lat, lon } = S.cam, top = Math.min(90, lat + dLat / 2), low = Math.max(-90, lat - dLat / 2);
  const dLon = Math.min(360, dLat / Math.max(Math.cos(Math.min(89.9, Math.abs(lat) + dLat / 3) * RAD), .01)), west = dLon === 360 ? -180 : lon - dLon / 2, g = X.c.getContext("2d"), N = 2048;
  const need = []; for (const [k, step, use] of [["a", 45, 1], ["b", 5.625, want > 50]]) if (use) for (let r = Math.floor((90 - top) / step); r * step < 90 - low; r++) for (let q = Math.floor((west + 180) / step); q * step - 180 < west + dLon; q++) { const n = `${r}_${mod(q, 360 / step)}`; if (k === "a" || X.b.has(n)) need.push([`${k}/${n}`, q * step - 180, 90 - r * step, step]); }
  const ready = need.filter(t => tile(t[0]).ok), key = [west, top, dLon, ...ready.map(t => t[0])].join(); if (key === X.key) return scale(); if (!ready.length) return; X.key = key;
  g.clearRect(0, 0, N, N); g.imageSmoothingQuality = "high"; for (const [n, a, b, step] of ready) { const x0 = Math.floor((a - west) / dLon * N), x1 = Math.ceil((a + step - west) / dLon * N), y0 = Math.floor((top - b) / (top - low) * N), y1 = Math.ceil((top - b + step) / (top - low) * N); g.drawImage(tile(n), x0, y0, x1 - x0, y1 - y0); }
  u.box.value.set((west + 180) / 360, (low + 90) / 180, dLon / 360, (top - low) / 180); u.xOn.value = 1; X.tex.needsUpdate = true; draw(); scale();
}
function scale() { const q = siteNear(), i = q?.s.nest && S.on.photo ? NEST.findLastIndex((n, i) => q.s.nest[i]?.visible && q.m < n[1]) : -1; if (i >= 0 && isNaN(CLOSE[q.s.n][0])) { $("sharp").textContent = i === 2 ? `Photo: ${CLOSE[q.s.n][5]}` : `Photo: ${i ? CLOSE[q.s.n][2] : NEST[i][4]} per pixel, NASA`; return; }
  if (i >= 0) { const id = CLOSE[q.s.n][0]; $("sharp").textContent = `Photo: ${NEST[i][4]} per pixel, ${i || id > 15 ? "NASA" : "Japan"}${i === 2 ? `, ${CLOSE[q.s.n][1].split(" ").slice(1).join(" ")}` : ""}`; return; }
  const { lat, lon } = S.cam, polar = Math.abs(lat) > 72, best = mat.uniforms.xOn.value < .5 || polar ? 2670 : density() > 50 && sharpAt(lat, lon) ? 100 : 667; $("sharp").textContent = polar && poleM ? `Shaded height: ${poleM} m per pixel` : S.on.photo ? `Photo: ${best < 1000 ? best + " m" : "2.7 km"} per pixel` : ""; }
/* ---- landing sites seen from a few hundred metres up (pipeline/apollo.py) ----
   Each site has three nested squares, drawn on their own curved patches around the lander. Their corners are worked out relative to the lander,
   because positions on the whole globe are only good to about 20 cm on the graphics card. */
const CLOSE = {
  "Apollo 11": [11, "5 November 2011", 24, "The bright spot in the middle is the base of the lunar module. The instruments stand just south of it, and a footpath runs east to Little West crater."],
  "Apollo 12": [12, "19 August 2011", 23, "The bright spot in the middle is the base of the lunar module, on the edge of Surveyor crater. The thin dark lines are the astronauts' footpaths."],
  "Apollo 14": [14, "18 August 2011", 25, "The bright spot in the middle is the base of the lunar module. The thin dark lines are footpaths and the tracks of the cart the crew pulled."],
  "Apollo 15": [15, "6 November 2011", 25, "The bright spot in the middle is the base of the lunar module. The thin dark lines are footpaths and rover tracks."],
  "Apollo 16": [16, "6 November 2011", 24, "The bright spot in the middle is the base of the lunar module. The thin dark lines are footpaths and rover tracks."],
  "Apollo 17": [17, "14 August 2011", 22, "The bright spot in the middle is the base of the lunar module. The thin dark lines are footpaths and rover tracks."],
  "Luna 17": ["luna17", "", "1 m"], "Luna 21": ["luna21", "", "1.5 m"], "Chang'e 3": ["change3", "", "1.6 m"], "Chang'e 4": ["change4", "", "1.4 m"],
  "Chandrayaan-3": ["ch3", "", "1 m", "", "data/ask-first/ch3_1.webp", "28 cm per pixel, India"] }; // robots: two squares only, and the sharpness of the inner one
const MOON = 1737400, NEST = [[3, 15360, 40, 120e3, "7.5 m"], [2, 2048, 8, 16e3, "1 m"], [1, 512, 8, 6e3, "25 to 56 cm"]]; // file, half width in metres, grid, shown below this height, sharpness
const pfrag = `precision highp float;varying vec2 vu,vg;uniform sampler2D tP,tC,tD;uniform float data,sunOn,photo;uniform vec3 sun,eye,here;
void main(){float t=texture2D(tP,vu).r;vec2 e=min(vu,1.-vu);float a=photo*smoothstep(0.,.05,min(e.x,e.y));vec3 b=texture2D(tC,vg).rgb;float l=max(dot(b,vec3(.299,.587,.114)),.03);
vec3 f=normalize(eye),r=normalize(cross(vec3(0.,1.,0.),f)+vec3(1e-5)),L=normalize(f*1.3-r*.8+cross(f,r)*.7);float s=dot(here,sun),sh=mix(.97,1.25*max(s,0.)*smoothstep(-.06,.05,s)+.05,sunOn*(1.-data));
vec3 c=b/l*t,o=c*sh;if(data>.5){vec4 d=texture2D(tD,vg);vec3 q=d.rgb*(.62+.5*max(dot(here,L),0.))*clamp(t/l,.35,1.35)*.9;o=mix(c*.3*sh,q,d.a);}gl_FragColor=vec4(o,a);}`;
const siteNear = () => { let best = null, d = 1.5 * RAD; for (const s of SITES) if (CLOSE[s.n]) { const a = Math.acos(clamp(vec(S.cam.lat, S.cam.lon).dot(s.v), -1, 1)); if (a < d) { d = a; best = s; } } return best && { s: best, m: d * MOON }; };
function lowest() { const q = siteNear(); return q && S.on.photo ? 1 + clamp(300 * (q.m / 400) ** 1.35, 300, .035 * MOON) / MOON : 1.035; } // how close the camera may come, by distance from the nearest close-up
function nest(s, i) {
  const [k, half, n] = NEST[i], g = new THREE.BufferGeometry(), P = [], U = [], V = [], I = [];
  for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) { const x = b / n, y = a / n, lat = s.lat + (y * 2 - 1) * half / MOON / RAD, lon = s.lon + (x * 2 - 1) * half / MOON / RAD / Math.cos(s.lat * RAD), v = vec(lat, lon).sub(s.v); P.push(v.x, v.y, v.z); U.push(x, y); V.push((lon + 180) / 360, (lat + 90) / 180); if (a < n && b < n) { const o = a * (n + 1) + b; I.push(o, o + 1, o + n + 2, o, o + n + 2, o + n + 1); } }
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("g", new THREE.Float32BufferAttribute(V, 2)); g.setIndex(I);
  const u = mat.uniforms, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: "attribute vec2 g;varying vec2 vu,vg;void main(){vu=uv;vg=g;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: pfrag, transparent: true, depthTest: false, depthWrite: false, uniforms: { tP: { value: null }, here: { value: s.v }, tC: u.tC, tD: u.tD, data: u.data, sunOn: u.sunOn, photo: u.photo, sun: u.sun, eye: u.eye } }));
  m.position.copy(s.v); m.renderOrder = i + 1; m.visible = false; m.frustumCulled = false; scene.add(m);
  new THREE.TextureLoader().load(i === 2 && CLOSE[s.n][4] || `tiles/s/${CLOSE[s.n][0]}_${k}.webp`, t => { t.format = THREE.RedFormat; t.anisotropy = R.capabilities.getMaxAnisotropy(); m.material.uniforms.tP.value = t; draw(); later(30); });
  return m;
}
function nests() { // load what the view needs, show what has loaded, and drop sites left behind
  const q = siteNear(), up = (S.cam.d - 1) * MOON; for (const s of SITES) if (s.nest) { const on = q?.s === s; s.nest.forEach((m, i) => { if (m) m.visible = on && S.on.photo && up < NEST[i][3] && !!m.material.uniforms.tP.value; }); if (!on && up < 3e5) { for (const m of s.nest) if (m) { scene.remove(m); m.material.uniforms.tP.value?.dispose(); m.geometry.dispose(); m.material.dispose(); } s.nest = null; } }
  return q;
}
function warm() { const q = siteNear(), up = (S.cam.d - 1) * MOON; if (!q || !S.on.photo) return; NEST.forEach((n, i) => { if (up < n[3] && !(i === 2 && isNaN(CLOSE[q.s.n][0]) && !CLOSE[q.s.n][4]) && !(q.s.nest ||= [])[i]) q.s.nest[i] = nest(q.s, i); }); }
function draw() { if (!queued) { queued = true; requestAnimationFrame(render); } }
function project(v, w, h) { if (v.dot(cam.position) < 1 + Math.min(.02, (S.cam.d - 1) * .57)) return null; const q = v.clone().project(cam); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h]; }
function render() {
  queued = false; if (!R) return; const c = $("gl"), w = c.clientWidth, h = c.clientHeight;
  if (render.w !== w || render.h !== h) { R.setSize(w, h, false); render.w = w; render.h = h; cam.aspect = w / h; }
  const wide = innerWidth > 960; cam.fov = w < h ? 38 * Math.min(1.5, h / w) : 38; cam.near = Math.min(.01, (S.cam.d - 1) * .3); wide ? cam.setViewOffset(w, h, -PANEL / 2, 0, w, h) : cam.clearViewOffset(); cam.updateProjectionMatrix();
  cam.position.copy(vec(S.cam.lat, S.cam.lon)).multiplyScalar(S.cam.d); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const u = mat.uniforms; u.eye.value.copy(cam.position); u.sun.value.copy(vec(0, S.sub)); u.photo.value = +S.on.photo; u.relief.value = +S.on.relief; u.sunOn.value = +S.on.sun; u.data.value = S.layer && S.painted === S.layer ? 1 : 0; u.pol.value = LAY[S.layer]?.polar ? 1 : 0; const cs = `${S.cam.lat},${S.cam.lon},${S.cam.d},${w},${S.on.photo},${S.on.relief}`; if (cs !== X.cs) { X.cs = cs; later(140); }
  const by = nests(), low = by && S.on.photo && S.cam.d - 1 < 6e3 / MOON ? by.s : null; R.render(scene, cam);
  const pb = $("panel").offsetTop + $("panel").offsetHeight, boxes = [], hit = (x, y, hw) => boxes.some(b => Math.abs(b[0] - x) < b[2] + hw && Math.abs(b[1] - y) < 16), first = s => (s === S.site) * 4 + (s === S.hover) * 2 + s.crew;
  for (const s of SITES) { s.xy = S.on.sites ? project(s.v, w, h) : null; if (s.xy && wide && s.xy[0] < PANEL && s.xy[1] < pb) s.xy = null; s.el.hidden = !s.xy || s === low; if (s.xy) { s.el.style.transform = `translate(${s.xy[0]}px,${s.xy[1]}px)`; boxes.push([s.xy[0], s.xy[1], 6]); } }
  for (const s of [...SITES].sort((a, b) => first(b) - first(a))) { s.lb.hidden = true; if (!s.xy) continue; const hw = s.n.length * 3.3 + 5, side = [1, -1].find(k => { const x = s.xy[0] + k * (hw + 11); return x - hw > 0 && x + hw < w && !hit(x, s.xy[1], hw); }) ?? (first(s) > 1 ? 1 : 0); if (!side) continue; const x = s.xy[0] + side * (hw + (s === low ? 34 : 11)); boxes.push([x, s.xy[1], hw]); s.lb.hidden = false; s.lb.style.transform = `translate(${x}px,${s.xy[1]}px) translate(-50%,-50%)`; }
  trail(w, h, boxes, hit, (x, y) => wide && x < PANEL && y < pb); quakeMarks(w, h, (x, y) => wide && x < PANEL && y < pb);
  let used = 0; const R1 = h / 2 / Math.tan(cam.fov / 2 * RAD) / Math.min(Math.sqrt(S.cam.d ** 2 - 1), (S.cam.d - 1) * 1.35), px = p => p.km / 1737.4 * R1;
  if (S.on.names || S.place) for (const p of S.place ? [S.place, ...PLACES] : PLACES) {
    const me = p === S.place, big = px(p); if (used === pool.length || !me && big < 26) break; if (me && used || !me && (!S.on.names || p.kind === "sea" ? big < 40 : big < (wide ? 34 : 44))) continue;
    if (!S.on.names && !me) break; const q = project(p.v, w, h), t = called(p), hw = t.length * 3.2 + 4, y = me ? q && q[1] + 20 : q && q[1]; if (!q) continue;
    if (!me && (wide && q[0] - hw < PANEL && y < pb || q[0] - hw < 0 || q[0] + hw > w || hit(q[0], y, hw))) continue;
    boxes.push([q[0], y, hw]); const el = pool[used++]; el.textContent = t; el.hidden = false; el.className = me ? "me" : ""; el.style.transform = `translate(${q[0]}px,${y}px) translate(-50%,-50%)`; }
  for (let i = used; i < pool.length; i++) pool[i].hidden = true;
  const q = project(vec(S.lat, S.lon), w, h); $("pin").hidden = !q || S.site && S.site === low; if (q) $("pin").style.transform = `translate(${q[0]}px,${q[1]}px)`;
}

/* ---- data colors ---- */
/* what made the ground, our own seven groups of the USGS map's 49 units (pipeline/more.py): name, color, story. Craters share one hue, and the oldest are darkest. */
const MADE = [["", "#000000"], ["Lava plains and volcanic ash", "#D0503C", "Lava flooded low ground here and cooled into dark basalt."], ["Youngest craters", "#92E6D8", "Impacts in the last 3.2 billion years or so. The youngest still have bright rays and fresh rock."], ["Middle-aged craters", "#18A08C", "Impacts about 3.2 to 3.85 billion years ago."], ["Oldest craters", "#0F5F55", "Impacts more than about 3.85 billion years ago, worn down since."],
  ["Light plains", "#BC941A", "Smooth, pale, level ground, mostly debris that big impacts spread and settled into low places."], ["Debris from giant impacts", "#6A60E6", "Rock thrown out or pushed up when impacts dug the Moon's great basins."], ["Old highlands", "#8C8780", "Ancient, heavily cratered crust."]];
const AGES = { "Copernican": "the last 1.1 billion years", "Eratosthenian": "about 1.1 to 3.2 billion years ago", "Eratosthenian-Imbrian": "more than 1.1 billion years ago", "Imbrian": "about 3.2 to 3.85 billion years ago", "Imbrian-Nectarian": "about 3.2 to 3.9 billion years ago", "Nectarian": "about 3.85 to 3.92 billion years ago", "Pre-Nectarian": "more than 3.92 billion years ago" };
const milli = i => (G.gravity.d[i] - 1) * 10 - 1270; // milligals, on a sphere of 1,738 km
const LAY = {
  height: { stops: [[-9000,"#0B2E66"],[-4500,"#3F7FD0"],[0,"#C9CED4"],[5000,"#D08A4A"],[10800,"#6B2F0E"]], ticks: ["−9 km","0","+10.8 km"], note: "Height above or below a 1,737.4 km sphere. Laser altimeter." },
  temp: { stops: [[20,"#120A12"],[90,"#4A1B1E"],[180,"#96382A"],[270,"#DB6B3C"],[340,"#F7A673"],[400,"#FFF0DC"]], ticks: ["20 K","210 K","400 K"], note: "Average surface temperature at the time on the slider, from NASA. Where NASA has no reading, we estimate it from China's. Cells without color have neither." },
  iron: { stops: [[0,"#0C2B2C"],[6,"#1C5F5C"],[12,"#2FA094"],[18,"#86D9C6"],[24,"#EAFBF4"]], ticks: ["0","12","24 wt%"], note: "Iron, given as FeO by weight. The average of NASA's and Japan's maps from 50° N to 50° S, and NASA's alone beyond that." },
  titan: { stops: [[0,"#16122E"],[3,"#3F3684"],[6,"#6F62C9"],[9,"#ABA3EC"],[12,"#EEECFF"]], ticks: ["0","6","12 wt%"], note: "Titanium, given as TiO₂ by weight. China's map, worked out from Japan's photos and returned samples. NASA's beyond 65° north and south.", v: i => titan(i) },
  feld: { stops: [[20,"#2A2008"],[40,"#6B5418"],[60,"#A88A34"],[80,"#D9C27A"],[100,"#FBF5DF"]], ticks: ["20","60","100%"], note: "Feldspar, the pale mineral of the highlands, worked out from Japan's photos. 50° N to 50° S.", v: i => pick8(G.minerals.d[i], b => b / 2) },
  water: { stops: [[0,"#081B3A"],[75,"#15478C"],[150,"#2F7FD6"],[225,"#86BDF2"],[300,"#EAF5FF"]], ticks: ["0","150","300 ppm"], note: "Water in the top layer of soil, seen in infrared from India's Chandrayaan-1. Give or take 20%. Near side only; bare gray has no reading.", v: i => pick8(G.water.d[i], b => b * 8) },
  mag: { stops: [[0,"#22081C"],[3.5,"#6E1B55"],[7,"#B83A8C"],[10.5,"#EA8BC4"],[14.14,"#FFEAF6"]], ticks: ["0","50","200+ nT"], note: "Field at the surface, calculated from Japanese and NASA readings in orbit. Earth's is at least 25,000 nT.", v: i => G.magnet.d[i] / 10 },
  geology: { w: 2880, h: 1440, need: ["geology"], note: "USGS geologic map, 2020. Geologists drew it from photos and heights, so borders and ages are their judgment. We sorted its 49 kinds of ground into seven.", cats: MADE.map(m => m[1]), keys: MADE.map(m => [m[1], m[0]]).slice(1), v: i => G.unit[G.geology.d[i]]?.[3] ?? null, f: (v, i) => G.unit[G.geology.d[i]][2] },
  rocks: { w: 2880, h: 1440, need: ["rocks"], stops: [[0,"#1B1410"],[.5,"#3E2A1C"],[.8,"#8A5A2E"],[1.4,"#E0A050"],[2.4,"#FFF3D6"]], ticks: ["0","0.6","2.6","6%"], note: "Share of the ground covered by rocks about a meter across or larger. Rocks stay warm at night, so NASA's Diviner can tell them from soil. 60° N to 60° S.", v: i => pick8(G.rocks.d[i], b => b / 50), f: v => `${(v * v).toFixed(1)}% boulders` },
  gravity: { need: ["gravity"], stops: [[-400,"#1F3F8F"],[-200,"#5C86D6"],[0,"#C9CED4"],[200,"#DE8A57"],[400,"#8F2F12"]], ticks: ["−400","0","+400 mGal"], note: "How much stronger or weaker gravity pulls than on a smooth Moon, from NASA's GRAIL. 400 milligals is a quarter of one percent of the Moon's gravity.", v: i => milli(i), f: v => `${v < 0 ? "−" : "+"}${Math.abs(v)} mGal` },
  crust: { need: ["crust"], stops: [[0,"#2A0E3A"],[15,"#5E2B78"],[30,"#9A5BB0"],[45,"#CFA0D8"],[65,"#F7E9FA"]], ticks: ["0","33","65 km"], note: "Thickness of the crust, worked out from gravity and height. The middle of four models, which differ by about 9 km.", v: i => (G.crust.d[i] + G.crust.d[W * H + i] - 2) / 6, f: v => `about ${Math.round(v)} km of crust` },
  radar: { w: 1440, h: 720, need: ["radar"], stops: [[.3,"#101B12"],[.5,"#2C5A36"],[.7,"#5FA05E"],[.9,"#B5D98C"],[1.2,"#FBFFE0"]], ticks: ["0.3","0.75","1.2"], note: "Radar ratio from NASA's Mini-RF, 12.6 cm waves. High means the ground is rough or full of rocks. In places that never see the Sun it can also mean ice, and radar alone can't tell which. Gaps have no reading.", v: i => pick8(G.radar.d[i], b => b / 125), f: v => `radar ratio ${v.toFixed(2)}` },
  light: { polar: true, need: ["light"], stops: [[0,"#0B1026"],[20,"#3A3F63"],[40,"#8A7A5E"],[60,"#E3B24A"],[80,"#FFF6CF"]], ticks: ["0","40","80% of the time"], keys: [["#5B5BF0", "Never sunlit"]], note: "Share of the time the Sun is up, within 15° of each pole. Worked out from NASA's height map and the Sun's path over many years.", f: v => v === null ? null : v < 0 ? "never sunlit" : `sunlit ${Math.round(v)}% of the time` } };
for (const [k, f] of Object.entries({ height: v => `${v < 0 ? "−" : "+"}${Math.abs(v).toLocaleString("en-US")} m`, temp: show, iron: v => `${v.toFixed(1)} wt% iron oxide`, titan: v => `${v.toFixed(1)} wt% titanium oxide`, feld: v => `${Math.round(v)}% feldspar`, water: v => v < 8 ? "under 8 ppm water" : `${v} ppm water`, mag: v => `${nT(v * v)} nT` })) LAY[k].f = f;
const pick8 = (b, f) => b ? f(b - 1) : null; // map bytes start at 1, and 0 is a gap
const titan = i => { const b = G.rock.d[i]; if (b) return (b - 1) / 15; const y = Math.floor(i / W), lp = Math.abs(89.75 - y / 2) > 64 ? lpAt(89.75 - y / 2, -179.75 + i % W / 2) : null; return lp ? lp[6] : null; };
const timed = () => S.layer === "temp", iron = i => { const a = G.feo.d[i], b = G.feoJ.d[i]; return (b ? (a + b) / 2 : a) / 100; };
for (const l of Object.values(LAY)) if (l.stops) { const a = l.stops[0][0], b = l.stops.at(-1)[0], hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); l.a = a; l.b = b; l.lut = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) { const x = a + (b - a) * i / 255; let k = 1; while (k < l.stops.length - 1 && x > l.stops[k][0]) k++; const [x0, c0] = l.stops[k - 1], [x1, c1] = l.stops[k], f = (x - x0) / (x1 - x0), p = hex(c0), q = hex(c1); for (let j = 0; j < 3; j++) l.lut[i * 3 + j] = p[j] + (q[j] - p[j]) * f; } }
const SHEET = {}; // one texture for each grid size
function sheet(w, h) { if (w === W) return [px, dataTex]; return SHEET[w] ||= (() => { const a = new Uint8Array(w * h * 4), t = new THREE.DataTexture(a, w, h); t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; return [a, t]; })(); }
function paintPoles(l) { // north on the left, south on the right, as in the file; textures start at the bottom row
  const u = mat.uniforms; if (u.tS.value) return; const { w, h, d } = G.light, a = new Uint8Array(w * h); for (let y = 0; y < h; y++) a.set(d.subarray(y * w, (y + 1) * w), (h - 1 - y) * w);
  const t = u.tS.value = new THREE.DataTexture(a, w, h, THREE.RedFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  const c = new Uint8Array(1024); for (let i = 0; i < 256; i++) { const k = clamp(Math.round((i - 1) / 2 / l.b * 255), 0, 255) * 3; c.set(i ? [l.lut[k], l.lut[k + 1], l.lut[k + 2], 255] : [91, 91, 240, 255], i * 4); } const k = u.tK.value = new THREE.DataTexture(c, 256, 1); k.needsUpdate = true;
}
function paint() {
  const l = LAY[S.layer]; if (!l || !dataTex || !G.ready || l.need?.some(n => !G[n])) return; S.painted = S.layer; if (l.polar) return paintPoles(l);
  const T = G.temp?.d, w = l.w || W, h = l.h || H, n = W * H, [out, t] = sheet(w, h), cats = l.cats?.map(s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, o = ((h - 1 - y) * w + x) * 4; let v = null;
    if (S.layer === "temp") { const h = hourAt(-179.75 + x / 2), a = Math.floor(h) % 24, f = h - Math.floor(h), p = T[a * n + i], q = T[(a + 1) % 24 * n + i]; if (p && q) v = (p * (1 - f) + q * f) / 10; }
    else if (S.layer === "iron") v = iron(i); else if (l.v) v = l.v(i); else v = G.height.d[(y * 4 + 2) * 2880 + x * 4 + 2] - 10000;
    if (v === null) { if (x) { out[o] = out[o - 4]; out[o + 1] = out[o - 3]; out[o + 2] = out[o - 2]; } out[o + 3] = 0; continue; } if (cats) { const c = cats[v]; out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255; continue; }
    const k = clamp(Math.round((v - l.a) / (l.b - l.a) * 255), 0, 255) * 3; out[o] = l.lut[k]; out[o + 1] = l.lut[k + 1]; out[o + 2] = l.lut[k + 2]; out[o + 3] = 255; }
  t.needsUpdate = true; mat.uniforms.tD.value = t;
}
/* the value under the pointer, in words */
function readout(lat, lon) {
  const l = LAY[S.layer]; if (!l || S.painted !== S.layer) return ""; if (l.polar) { const v = sunny(lat, lon); return v === null ? "" : l.f(v); } if (S.layer === "temp") { const k = tempAt(lat, lon, hourAt(lon)); return k === null ? "" : show(k); } if (S.layer === "height") return l.f(at(G.height, lat, lon) - 10000);
  const w = l.w || W, h = l.h || H, i = cell({ w, h }, lat, lon), v = S.layer === "iron" ? iron(i) : l.v(i); return v === null ? "no reading" : l.f(v, i);
}
/* maps that are only fetched when something needs them */
const LATE = {}, bring = n => LATE[n] ||= grid(`data/${n}.png`).then(g => { G[n] = g; }, e => { delete LATE[n]; throw e; });
const polar = (lat, lon) => { const r = 2 * 1737.4 * Math.tan((90 - Math.abs(lat)) * RAD / 2); return [r * Math.sin(lon * RAD), -Math.sign(lat) * r * Math.cos(lon * RAD)]; }; // kilometers right and up from the pole
function sunny(lat, lon) { if (Math.abs(lat) < 75 || !G.light) return null; const [x, y] = polar(lat, lon), c = Math.floor((x + 460.8) / .48), r = Math.floor((460.8 - y) / .48), b = G.light.d[clamp(r, 0, 1919) * 3840 + clamp(c, 0, 1919) + (lat < 0 ? 1920 : 0)]; return b ? (b - 1) / 2 : -1; } // percent of the time, or -1 for never
function setLayer(k) {
  S.layer = S.layer === k ? null : k; document.querySelectorAll("[data-layer]").forEach(b => { const on = b.dataset.layer === S.layer; b.setAttribute("aria-pressed", on); if (on) { b.closest("details").open = true; b.closest("details").append($("key")); } }); const l = LAY[S.layer]; $("key").hidden = !l; $("telem").textContent = ""; if (!l) return draw();
  $("bar").hidden = $("ticks").hidden = !l.stops; if (l.stops) { const c = $("bar").getContext("2d"); for (let i = 0; i < 180; i++) { const k = Math.round(i / 179 * 255) * 3; c.fillStyle = `rgb(${l.lut[k]},${l.lut[k + 1]},${l.lut[k + 2]})`; c.fillRect(i, 0, 1, 8); } $("ticks").replaceChildren(...l.ticks.map(t => Object.assign(document.createElement("span"), { textContent: t }))); }
  $("swatch").replaceChildren(...(l.keys || []).map(([c, n]) => { const d = document.createElement("span"), i = document.createElement("i"); i.style.background = c; d.append(i, n); return d; }));
  const need = (l.need || []).filter(n => !G[n]), mine = S.layer; $("keynote").textContent = need.length ? "Loading this map…" : l.note; if (need.length) Promise.all(need.map(bring)).then(() => { fresh(); if (S.layer === mine) { $("keynote").textContent = l.note; paint(); draw(); } }, () => { if (S.layer === mine) $("keynote").textContent = "This map didn't load. Turn it off and on to try again."; }); else paint();
  if (l.polar && Math.abs(S.cam.lat) < 62) look(-88, S.cam.lon, Math.min(FIT, 2.15)); draw();
}

/* ---- spot answer ---- */
const coord = (a, p, n) => `${Math.abs(a).toFixed(2)}° ${a >= 0 ? p : n}`;
function near(lat, lon) { const v = vec(lat, lon); let best = null; for (const p of PLACES) if (ROUND.has(p.kind) && p.km < (best?.km ?? 1e9) && Math.acos(clamp(v.dot(p.v), -1, 1)) * 1737.4 < p.km / 2) best = p; return best; }
function lpAt(lat, lon) { return G.lp?.find(r => lat >= r[0] && lat <= r[1] && lon >= r[2] && lon <= r[3]); }
function spot() {
  const { lat, lon } = S, hS = hourAt(lon), z = at(G.height, lat, lon) - 10000, sl = at(G.slope, lat, lon) / 4, tn = at(G.tmin, lat, lon) / 10, tx = at(G.tmax, lat, lon) / 10;
  const curve = Array.from({ length: 24 }, (_, h) => { const i = h * W * H + cell(G.temp, lat, lon, 360), x = G.temp.d[i]; return x && !G.fill.d[i] ? x / 10 : null; }), full = curve.map((x, h) => x ?? (G.temp.d[h * W * H + cell(G.temp, lat, lon, 360)] / 10 || null));
  let ramp = 0, gaps = 0; for (let i = 0; i < 24; i++) { const a = curve[i], b = curve[(i + 1) % 24]; if (a === null) gaps++; if (a !== null && b !== null && Math.abs(b - a) > Math.abs(ramp)) ramp = b - a; }
  const noon = SOLAR * Math.cos(lat * RAD), hd = at(G.feo, lat, lon) / 100, fe = iron(cell(G.feo, lat, lon, 360)), lp = lpAt(lat, lon), jp = at(G.feoJ, lat, lon) / 100 || null, ci = cell(G.ce2, lat, lon, 360), di = cell(G.ce2d, lat, lon, 180);
  const cn = Array.from({ length: 12 }, (_, k) => G.ce2.d[k * W * H + ci] / 10 || null), diff = Array.from({ length: 12 }, (_, k) => { const x = G.ce2d.d[k * 360 * 180 + di]; return x ? x / 2 - 60 : null; });
  return { lat, lon, z, sl, tn, tx, curve, full, ramp: ramp / DAY_H, gaps, noon, hd, fe, lp, jp, cn, diff, mat: material(fe, hd, lp, jp) };
}
function material(fe, hd, lp, jp) {
  if (!lp) return null; const [, , , , wide, feS, ti, tiS, al, alS] = lp;
  // Our own cut-offs: published highlands soils sit near 4-6 wt% FeO and mare soils near 13-22 wt%.
  const type = x => x < 8 ? 'highlands' : x < 13 ? 'mixed' : 'mare', maps = [hd, jp, wide].filter(x => x !== null), odd = maps.find(x => type(x) !== type(fe)), split = odd !== undefined, span = Math.max(...maps) - Math.min(...maps);
  const kind = fe < 8 ? "Highlands-type soil, rich in pale feldspar" : fe < 13 ? "Mixed highlands and mare soil" : `Mare-type soil from dark basalt, ${ti >= 5 ? "high" : "low to medium"} titanium`;
  const edge = Math.min(Math.abs(fe - 8), Math.abs(fe - 13)), gap = Math.max(...maps.map(x => Math.abs(fe - x)));
  const sure = split ? "Low" : edge > 2 * feS && gap < 2 ? "High" : edge > feS && gap < 4 ? "Medium" : "Low";
  const why = sure === "High" ? `${jp === null ? "NASA's two iron maps agree" : "NASA and Japanese iron maps agree"}, and the value is well clear of our cut-offs.` : `${gap >= 2 ? `The iron maps here differ by ${span.toFixed(1)} wt%. ` : ""}${split ? `${odd === hd ? "NASA's map" : odd === jp ? "Japan's map" : "NASA's wide-area average"} points to ${type(odd)} soil instead. ` : ""}${edge <= 2 * feS ? "The value is close to one of our cut-offs." : ""}`;
  const ranked = SIMS.map(s => ({ ...s, dist: Math.hypot((s.feo - fe) / 5, (s.ti - ti) / 2.5, (s.al - al) / 6) })).sort((a, b) => a.dist - b.dist);
  return { fe, ti, tiS, al, alS, kind, sure, why, sim: ranked[0], next: ranked[1] };
}
function verdict(p) {
  const { lo, hi } = S.lim; if (!(p.tn && p.tx)) return "Not enough temperature data here to check a chamber."; if (!(lo < hi)) return "Enter a coldest limit below the hottest limit.";
  const t = p.curve.filter(x => x !== null), ok = t.filter(x => x >= lo && x <= hi).length, out = [];
  if (lo > p.tn) out.push(`${Math.round(lo - p.tn)} K too warm for the night`); if (hi < p.tx) out.push(`${Math.round(p.tx - hi)} K short of the hottest part of the day`);
  return out.length ? `This chamber is ${out.join(" and ")}. It covers ${ok} of the ${t.length} Moon hours with data.` : "This chamber covers the full temperature range at this spot.";
}
function chart(p) {
  const w = $("body").clientWidth - 28 || 340, h = 120, l = 30, b = 18, X = t => l + t / 24 * (w - l - 4), Y = k => 6 + (1 - k / 400) * (h - b - 6), v = [...p.full, p.full[0]];
  let d = "", pen = false; v.forEach((k, i) => { if (k === null) pen = false; else { d += `${pen ? "L" : "M"}${X(i).toFixed(1)} ${Y(k).toFixed(1)}`; pen = true; } });
  let c = "", up = false, dots = ""; p.cn.forEach((k, i) => { if (k === null) { up = false; return; } const x = X(2 * i + 1).toFixed(1), y = Y(k).toFixed(1); c += `${up ? "L" : "M"}${x} ${y}`; up = true; dots += `<circle cx="${x}" cy="${y}" r="2.5" fill="#C08A1A"/>`; });
  return `<svg id="tc" viewBox="0 0 ${w} ${h}" role="img" aria-label="Surface temperature over one Moon day"><rect x="${X(6)}" y="6" width="${X(18) - X(6)}" height="${h - b - 6}" fill="rgba(79,209,255,.07)"/>${[0, 200, 400].map(k => `<line x1="${l}" x2="${w - 4}" y1="${Y(k)}" y2="${Y(k)}" stroke="rgba(110,190,230,.16)"/><text x="${l - 5}" y="${Y(k) + 3}" text-anchor="end">${k}</text>`).join("")}<path d="${c}" fill="none" stroke="#C08A1A" stroke-width="2"/>${dots}<path d="${d}" fill="none" stroke="#4C84F0" stroke-width="2" stroke-linejoin="round"/><line id="tl" y1="6" y2="${h - b}" stroke="#4FD1FF"/><circle id="td" r="4.5" fill="#4C84F0" stroke="#07111B" stroke-width="2"/>${[[0, "0h"], [6, "6h"], [12, "12h"], [18, "18h"], [24, "24h"]].map(([t, s]) => `<text x="${X(t)}" y="${h - 4}" text-anchor="${t === 24 ? "end" : t ? "middle" : "start"}">${s}</text>`).join("")}</svg>`;
}
// Chang'e-2 minus the archive's thermal model: 16th, 50th and 84th percentile over the Moon for each two-hour bin (pipeline/build.py change)
const USUAL = [[-33.2,-27.1,-15.3],[-36.2,-29.8,-17.5],[-41.2,-34.1,-21.7],[-38.1,-31.5,-18.1],[-20.4,-9.9,-3.2],[-2.7,2.9,9.3],[8.7,12.6,16.2],[10.4,13.3,16.6],[5.9,10.3,15.5],[-12,-8.5,-2],[-21.7,-15.9,-7.1],[-27.7,-21.7,-11]];
const sgn = x => `${x < 0 ? "−" : "+"}${Math.abs(x).toFixed(0)}`, chip = (ok, t) => `<span class="chip ${ok ? "ok" : "no"}">${ok ? "✓" : "≠"} ${t}</span>`;
function compare(p) {
  const T = '<span class="tag m">measured</span>', f = x => x.toFixed(1); let th = "";
  const seen = p.diff.map((x, k) => x === null ? null : { x, k, out: x < USUAL[k][0] ? -1 : x > USUAL[k][2] ? 1 : 0 }).filter(Boolean);
  if (seen.length) { const odd = seen.filter(s => s.out), ok = odd.length <= seen.length / 2, big = [...seen].sort((a, b) => Math.abs(b.x - USUAL[b.k][1]) - Math.abs(a.x - USUAL[a.k][1]))[0], day = seen.find(s => s.k === 6) || seen.find(s => s.k === 7) || seen.find(s => s.k === 5), night = seen.find(s => s.k === 0) || seen.find(s => s.k === 1) || seen.find(s => s.k === 11), hr = k => `${2 * k}:00 to ${2 * k + 2}:00`;
    th = `<h4>Temperature ${chip(ok, ok ? "Usual pattern" : "Stands out")}</h4><p>China's Chang'e-2 reading minus a model built from NASA and Japanese data:</p><dl>${[["Midday", day], ["Night", night]].filter(q => q[1]).map(([t, s]) => `<div><dt>${t}, ${hr(s.k)}</dt><dd>${sgn(s.x)} K here; ${sgn(USUAL[s.k][1])} K is typical for the Moon</dd></div>`).join("")}</dl><p>${ok ? "This spot follows the Moon-wide pattern." : `This spot is outside the usual range in ${odd.length} of ${seen.length} time slots, most at ${hr(big.k)}.`} The model leaves out how soil absorbs radio waves, so a gap everywhere is expected. The archive links much of the local variation to titanium-rich minerals.</p>`; }
  else th = `<h4>Temperature</h4><p>No Chang'e-2 comparison here. It covers 70° north to 70° south.</p>`;
  return fold("compare", "NASA and other countries", "", "", `<div class="cmp">${chemistry(p)}${ranks(p)}${th}</div>`);
}
const km = s => Math.acos(clamp(vec(S.lat, S.lon).dot(vec(s.lat, s.lon)), -1, 1)) * 1737.4;
function landing(p) {
  const s = S.site, others = SITES.filter(x => x !== s && km(x) < 60).sort((a, b) => km(a) - km(b)), go = others.length ? `<p>${s ? "Also nearby" : "Landings nearby"}: ${others.map(x => { const d = km(x); return `<button class="lnk" data-site="${SITES.indexOf(x)}">${x.n}</button> (${d < 1 ? "under 1" : Math.round(d)} km)`; }).join(", ")}</p>` : "";
  if (!s && S.place) { const q = S.place, d = document.createElement("span"); d.textContent = q.o.replace(/^"|"$/g, ""); return `<div class="blk"><h3>Named place</h3><p><b>${KINDS.find(k => k[0] === q.kind)?.[2] || SAY[q.kind]}, ${q.km < 10 ? q.km : Math.round(q.km)} km ${ROUND.has(q.kind) ? "across" : "long"}.</b></p><p>Name origin: ${d.innerHTML || "not recorded"}</p>${go}</div>`; }
  if (!s) return go && `<div class="blk"><h3>Moon landings</h3>${go}</div>`;
  const m = s.smp, src = m?.src || LAB, off = m && p.lp ? m.fe - p.fe : 0;
  const told = G.missions[s.n];
  return `<div class="blk"><h3>${told ? "The landing spot" : s.crew ? "Crewed landing" : "Robotic landing"} <span class="tag ${s.approx ? 'e">estimated position' : 'm">measured'}</span></h3>${told ? "" : `<p><b>${day(s.date)}, ${NATION[s.by][0] === "India and Japan" ? s.note.split(".")[0] : NATION[s.by][0]}.</b> ${s.by === "OT" ? s.note.split(". ").slice(1).join(". ") : s.note}</p>`}${m ? `<dl><div><dt>${told ? "Rocks and soil" : "Brought back"}</dt><dd>${told ? "" : `${m.m}. `}${m.n}</dd></div><div><dt>Iron in the soil, lab</dt><dd><b>${m.fe.toFixed(1)} wt% FeO</b>${m.range ? ` at the lander; ${m.range}` : ""}. <a href="${src[1]}">${src[0]}</a></dd></div>${p.lp ? `<div><dt>Iron from orbit</dt><dd>${p.fe.toFixed(1)} wt%${Math.abs(off) > 3 ? `, which is ${Math.abs(off).toFixed(1)} ${off > 0 ? "lower" : "higher"} than the lab value. Orbital values average many kilometers of ground` : ""}</dd></div>` : ""}</dl>` : ""}${CLOSE[s.n] && isNaN(CLOSE[s.n][0]) ? s.n === "Chandrayaan-3" ? '<p>The close-up was taken before the landing, so the lander is not in it.</p><p><button id="dive">Zoom in to the site</button></p>' : '<p><button id="dive">Zoom in to the lander</button></p>' : CLOSE[s.n] ? `<p><b>Seen from orbit.</b> NASA's Lunar Reconnaissance Orbiter took the close-up from ${CLOSE[s.n][2]} km up on ${CLOSE[s.n][1]}. ${CLOSE[s.n][3]}</p><p><button id="dive">Zoom in to the lander</button></p>` : ""}${go}</div>`;
}
/* ---- the other countries' maps (pipeline/world.py) ---- */
const layerAt = (g, k, rows, lat, lon) => g.d[k * rows * g.w + cell(g, lat, lon, rows)], TAG = { m: '<span class="tag m">measured</span>', o: '<span class="tag o">modeled</span>', e: '<span class="tag e">estimated</span>' };
// Europe's SMART-1 photos, linked and not copied. [place, address, taken, meters per pixel]
const ESA = [["Zucchius","39312-zucchius-crater-s-central-peaks","14 January 2006",68],["Hopmann","39223-crater-hopmann","25 January 2006",76],["Lomonosov","39790-crater-lomonosov","30 January 2006",190],["Gassendi","39693-crater-gassendi","13 January 2006",110],["Cuvier","39875-ridge-of-crater-cuvier","18 March 2006",53],["Sulpicius Gallus","39695-crater-sulpicius-gallus","18 March 2006",114],["Pythagoras","36375-pythagoras-crater","29 December 2004"],["Glushko","37704-crater-glushko","25 July 2005",150],["Kepler","39468-crater-kepler-anaglyph"],["Cassini","37790-crater-cassini","19 January 2005"],["Gruithuisen","39713-crater-gruithuisen-region","1 January 2006",195],["Mezentsev","39825-crater-mezentsev-annotated","16 May 2006"],["de Gasparis","38981-crater-de-gasparis","22 March 2006"],["Jacobi","39826-floor-of-crater-jacobi","18 March 2006",52],["Atlas","39717-crater-atlas","3 February 2006"],["Shackleton","https://www.esa.int/ESA_Multimedia/Images/2006/10/SMART-1_view_of_Shackleton_crater_at_lunar_South_Pole","13 January 2006",60],["@Apollo 11","39724-mare-tranquilitatis","5 February 2006",159]];
function europe() {
  const v = vec(S.lat, S.lon), hit = ESA.find(([n]) => { const at = n[0] === "@"; return (at ? SITES : PLACES).some(p => p.n === n.slice(+at) && Math.acos(clamp(v.dot(p.v), -1, 1)) * 1737.4 < (at ? 60 : p.km / 2 + 2)); }); if (!hit) return "";
  const [n, u, when, res] = hit; return `<div class="blk"><h3>Photo from Europe ${TAG.m}</h3><p>ESA's SMART-1 orbiter photographed ${n[0] === "@" ? "this area" : n}${when ? ` on ${when}` : ""}${res ? `, at ${res} m per pixel` : ""}. <a href="${u.startsWith("http") ? u : "https://sci.esa.int/web/smart-1/-/" + u}" target="_blank" rel="noopener">See the photo at ESA</a></p></div>`;
}
function deep(p) {
  const r = [["37 GHz, shallowest", 3], ["19.35 GHz", 2], ["7.8 GHz", 1], ["3 GHz, deepest", 0]].map(([t, k]) => [t, ...[0, 1].map(j => pick8(layerAt(G.deep, k * 2 + j, 180, p.lat, p.lon), b => Math.round(b / .85 + 60)))]); if (r.every(q => q[1] === null && q[2] === null)) return "";
  const f = x => x === null ? "no reading" : `${x} K`; return `<details class="more"><summary>Below the surface, from China</summary><table class="mini"><thead><tr><th>Chang'e-2 channel</th><th>Midday</th><th>Before dawn</th></tr></thead><tbody>${r.map(q => `<tr><th>${q[0]}</th><td>${f(q[1])}</td><td>${f(q[2])}</td></tr>`).join("")}</tbody></table><p>Lower frequencies come from deeper in the soil, where day and night even out. These are microwave brightness temperatures, which read a little below the soil's true temperature.</p></details>`;
}
const fold = (id, title, lead, tag, body) => `<details class="blk fold" data-fold="${id}"${S.open.has(id) ? " open" : ""}><summary><span>${title}</span><b>${lead}</b>${tag}</summary><div>${body}</div></details>`;
function minerals(p) {
  const v = [0, 3, 2, 1].map(k => pick8(layerAt(G.minerals, k, 360, p.lat, p.lon), b => b / 2)); if (v[0] === null) return fold("minerals", "Minerals", "No reading", TAG.o, "<p>Japan's mineral maps stop at 50° north and south.</p>");
  const n = x => x === null ? "no reading" : `${Math.round(x)}%`; return fold("minerals", "Minerals", `${n(v[0])} feldspar`, TAG.o, `<dl><div><dt>Feldspar</dt><dd>${n(v[0])}</dd></div><div><dt>Pyroxene</dt><dd>${n(v[1])} high in calcium, ${n(v[2])} low in calcium</dd></div><div><dt>Olivine</dt><dd>${n(v[3])}</dd></div></dl><p>Worked out from the color of the surface in photos by Japan's Kaguya. Each map is separate, so they don't add up to exactly 100%.</p>`);
}
const waterAt = p => pick8(layerAt(G.water, 0, 360, p.lat, p.lon), b => b * 8), magAt = p => (layerAt(G.magnet, 0, 360, p.lat, p.lon) / 10) ** 2, nT = x => x < 10 ? x.toFixed(1) : Math.round(x).toLocaleString("en-US");
function waterBlock(p) {
  const w = waterAt(p); return fold("water", "Water in the soil", w === null ? "No reading" : `${w < 8 ? "Under 8" : w} ppm`, TAG.o, w === null ? `<p>${Math.abs(p.lon) > 90 ? "The water map covers only the side facing Earth." : Math.abs(p.lat) > 80 ? "The water map stops at 80° north and south." : "The water map has no reading here."}</p>` : `<p><b>${w < 8 ? "Under 8" : `About ${w}`} parts per million</b>, give or take 20%. ${w < 8 ? "" : `That is about ${w} grams in a metric ton of soil.`}</p><p>This is water and hydroxyl in the thin top layer. NASA's instrument on India's Chandrayaan-1 saw it in infrared light. The authors ask readers to use the numbers with caution.</p>`);
}
function magnet(p) {
  const b = magAt(p), k = G.korea.find(r => Math.abs(r[0] - p.lat) <= .5 && Math.abs(r[1] - p.lon) <= .5);
  return fold("magnet", "Magnetic field", `${nT(b)} nT`, TAG.o, `<p><b>${nT(b)} nT at the surface.</b> ${b > 50 ? "That is stronger than 98% of the Moon." : b > 10 ? "That is stronger than about 80% of the Moon." : "About 4 in 5 places on the Moon are this weak."} Earth's field is 25,000 to 65,000 nT.</p><p>Calculated from readings by Japan's Kaguya and NASA's Lunar Prospector.</p>${k ? `<dl><div><dt>South Korea, ${k[5]} km up ${TAG.m}</dt><dd>${k[3].toFixed(1)} nT, read by Danuri</dd></div><div><dt>Same height ${TAG.o}</dt><dd>${k[4].toFixed(1)} nT, from Japan and NASA</dd></div></dl>` : ""}`);
}
/* ---- seven more kinds of data (pipeline/more.py) ----
   A block whose map is still on its way shows "Loading" and fills itself in. */
const BLOCKS = {
  rock: [["rocks", "soil"], p => { const b = pick8(at(G.rocks, p.lat, p.lon), x => ((x - 0) / 50) ** 2), k = at(G.soil, p.lat, p.lon), s = k ? (k - 128) / 8 : null; if (b === null && s === null) return `<div class="blk"><h3>Boulders and soil ${TAG.o}</h3><p>${Math.abs(p.lat) > 60 ? "NASA's rock map stops at 60° north and south, because slopes there confuse it." : "NASA's rock map has no reading here."}</p></div>`;
    return `<div class="blk"><h3>Boulders and soil ${TAG.o}</h3>${b === null ? "" : `<p><b>${b < .5 ? "Few boulders: under 0.5% of the ground." : `Boulders cover about ${b.toFixed(1)}% of the ground.`}</b> ${b < .5 ? "Most of the Moon is like this." : b > 1.35 ? "Fewer than 1 in 100 places on the Moon have more." : "The Moon's average is 0.4%."}</p>`}${s === null ? "" : `<p><b>${s < -1.5 ? "Looser soil than usual." : s > 1.7 ? "Firmer or rockier soil than usual." : "Ordinary soil for this latitude."}</b> At night it is ${Math.abs(s) < .25 ? "as warm as" : `${Math.abs(s).toFixed(1)} K ${s < 0 ? "colder" : "warmer"} than`} other ground this far from the equator. ${s < -1.5 ? "Fluffy soil lets go of its heat fast." : s > 1.7 ? "Packed soil, small stones and buried rocks hold heat longer. So can a slope that faces the evening Sun." : ""}</p>`}<p>Worked out from the heat NASA's Diviner saw at night. Boulders here means rocks about a meter across or larger. The map can't tell amounts under 0.5% apart.</p></div>`; }],
  geo: [["geology"], p => { const u = G.unit[at(G.geology, p.lat, p.lon)]; if (!u) return ""; return fold("geo", "Geologic map", MADE[u[3]][0], TAG.e, `<p><i class="sw" style="background:${MADE[u[3]][1]}"></i>${MADE[u[3]][2]}</p><dl><div><dt>On the USGS map</dt><dd>${u[2]} (${u[0]})</dd></div><div><dt>Age</dt><dd>${u[1]} period, ${AGES[u[1]]}</dd></div></dl><p>Geologists drew this map from photos and heights. Borders and ages are their best judgment, not a measurement at this spot.</p>`); }],
  grav: [["gravity", "crust"], p => { const m = milli(cell(G.gravity, p.lat, p.lon)), g = pull(p), lo = (layerAt(G.crust, 0, 360, p.lat, p.lon) - 1) / 3, hi = (layerAt(G.crust, 1, 360, p.lat, p.lon) - 1) / 3; return fold("grav", "Gravity and crust", `${g.toFixed(3)} m/s²`, TAG.m, `<dl><div><dt>Gravity here</dt><dd><b>${g.toFixed(3)} m/s²</b>, ${(g / 9.80665 * 100).toFixed(1)}% of Earth's. Someone who weighs 70 kg on a scale at home would read ${(70 * g / 9.80665).toFixed(1)} kg</dd></div><div><dt>Against a smooth Moon</dt><dd>${m < 0 ? "−" : "+"}${Math.abs(m)} milligals, or ${Math.abs(m / 1624.23).toFixed(2)}% ${m < 0 ? "weaker" : "stronger"}</dd></div><div><dt>Crust ${TAG.o}</dt><dd>${lo < 2 ? `up to ${Math.round(hi)}` : `${Math.round(lo)} to ${Math.round(hi)}`} km thick, depending on the model. The Moon's average is 34 to 43 km</dd></div></dl><p>NASA's twin GRAIL orbiters felt the pull in 2012. ${m > 150 && lo < 20 ? "Strong gravity over thin crust is a mascon: dense rock from the mantle and heavy lava lie close to the surface." : ""} We added the effect of this spot's height. The crust is worked out from gravity and height.</p>`); }],
  radar: [["radar", "radar_in"], p => { const c = pick8(at(G.radar, p.lat, p.lon), b => b / 125); let i = null; if (p.lat < -75) { const [x, y] = polar(p.lat, p.lon), a = Math.floor(x + 237.774), b = Math.floor(198.943 - y); if (a >= 0 && a < G.radar_in.w && b >= 0 && b < G.radar_in.h) i = pick8(G.radar_in.d[b * G.radar_in.w + a], b => b / 125); }
    if (c === null && i === null) return fold("radar", "Radar", "No reading", TAG.m, "<p>NASA's radar flew over in strips, and this spot is in a gap between them.</p>"); const w = c ?? i, dark = sunny(p.lat, p.lon) === -1;
    return fold("radar", "Radar", w < .42 ? "Smooth" : w < .75 ? "Typical" : "Rough", TAG.m, `<dl>${c === null ? "" : `<div><dt>NASA, 12.6 cm waves</dt><dd><b>${c.toFixed(2)}</b></dd></div>`}${i === null ? "" : `<div><dt>India, 24 cm waves</dt><dd><b>${i.toFixed(2)}</b>, from Chandrayaan-2</dd></div>`}</dl><p>The radar ratio compares two kinds of echo. Smooth soil gives a low number, and rocks about the size of the wave, on the surface or buried a few wavelengths down, give a high one. Half of the readings are below 0.56.${i !== null && c !== null ? " India's waves are twice as long and reach deeper. Around here the two maps don't rise and fall together, so treat both with care." : ""} ${dark ? "This place never sees the Sun, so a high number could also come from ice. Radar alone can't tell ice from rocks." : ""}</p>`); }],
  polar: [["light"], p => { const v = sunny(p.lat, p.lon); return v === null ? "" : `<p><b>${v < 0 ? "Real hills keep this spot dark. The Sun never reaches it." : v < 1 ? "Real hills keep this spot dark almost all the time." : `With real hills around it, this spot is sunlit about ${Math.round(v)}% of the time.`}</b> The numbers above are for open, level ground. NASA's height map and the Sun's path over many years give this answer, for a patch 480 m wide.</p>`; }],
  cLamp: [["light"], p => { const v = sunny(p.lat, p.lon), top = Math.round(p.noon); return `<div><dt>Lamp on the sample ${TAG.o}</dt><dd>${v < 0 ? "None. Direct sunlight never reaches this spot. Only faint light scattered from nearby hills does" : `0 to ${top} W/m² on level ground, solar spectrum with no air (AM0). The Sun stays low, so an upright side facing it gets up to 1,361`}</dd></div><div><dt>Light and dark ${TAG.o}</dt><dd>${v < 0 ? "Always dark" : `Sunlit about ${Math.round(v)}% of the time, in stretches set by the hills and the season`}</dd></div>`; }],
  cRock: [["rocks", "gravity"], p => { const b = pick8(at(G.rocks, p.lat, p.lon), x => (x / 50) ** 2); return `${b === null ? "" : `<div><dt>Rocks in the soil bed ${TAG.o}</dt><dd>${b < .5 ? "Large rocks are rare here, so a plain bed of soil is a fair match" : `Rocks a meter or larger cover ${b.toFixed(1)}% of the ground, so add rocks for a test of wheels, legs or drills`}</dd></div>`}<div><dt>Gravity ${TAG.m}</dt><dd>${pull(p).toFixed(3)} m/s². A chamber can't lower gravity, so hang part of the weight or use lighter test hardware</dd></div>`; }] };
const pull = p => 4902.80011526 / (1737.4 + p.z / 1000) ** 2 * 1000 + milli(cell(G.gravity, p.lat, p.lon)) * 1e-5; // m/s2: a round Moon at this height, plus what GRAIL felt
const late = (k, tag = "div") => { const [need, make] = BLOCKS[k]; if (need.every(n => G[n])) return make(P); for (const n of need) bring(n).then(fresh, () => {}); return `<${tag} class="${k[0] === "c" || k === "polar" ? "" : "blk "}wait" data-late="${k}">${k[0] === "c" ? "<dt>Loading</dt><dd>…</dd>" : "<p>Loading a map for this spot…</p>"}</${tag}>`; };
function fresh() { for (const e of $("body").querySelectorAll("[data-late]")) { const [need, make] = BLOCKS[e.dataset.late]; if (need.every(n => G[n])) e.outerHTML = make(P); } }

/* moonquakes: [name, lat, lon, depth, error in lat, error in lon, depth assumed] and [date, lat, lon, strength, note] */
const apart = (p, lat, lon) => Math.acos(clamp(vec(p.lat, p.lon).dot(vec(lat, lon)), -1, 1)) * 1737.4, sure = r => !r[6] && r[4] <= 15 && r[5] <= 15;
function quakeBlock(p) {
  const s = [...G.quakes.shallow].sort((a, b) => apart(p, a[1], a[2]) - apart(p, b[1], b[2]))[0], d = G.quakes.deep.filter(sure).sort((a, b) => apart(p, a[1], a[2]) - apart(p, b[1], b[2]))[0], f = r => { const k = apart(p, r[1], r[2]); return `about ${(k < 100 ? 100 : Math.round(k / 50) * 50).toLocaleString("en-US")} km away`; }, n = G.quakes.shallow.filter(r => apart(p, r[1], r[2]) < 600).length;
  return fold("quakes", "Moonquakes", n ? `${n} strong within 600 km` : "None strong nearby", TAG.o, `<dl><div><dt>Nearest shallow quake</dt><dd>${day(s[0])}, strength ${s[3].toFixed(1)}, ${f(s)}</dd></div><div><dt>Nearest deep source</dt><dd>${d[3]} km down, ${f(d)}</dd></div></dl><p>Apollo's detectors listened until 1977. They found ${G.quakes.shallow.length} shallow quakes, the strong kind that matters to a building, and more than 100 deep places that shake gently as Earth's tide pulls on the Moon. Strength is on the scale the Apollo team used in 1979, where the largest is 3.2.</p><p>All four detectors were on the near side, in one region. Positions can be off by 100 km or more, and far-side quakes were mostly missed. So "none nearby" can mean nobody was listening.</p><p><button data-quakes>Show moonquakes on the Moon</button></p>`);
}
function quakeMarks(w, h, skip) {
  if (!S.on.quakes || !G.quakes) return; const g = $("trail").getContext("2d"), r = R.getPixelRatio(); g.setTransform(r, 0, 0, r, 0, 0); g.setLineDash([]); const k = clamp(2.6 / S.cam.d, .8, 1.8);
  for (const q of G.quakes.deep) { const at = project(q.v ||= vec(q[1], q[2]), w, h); if (!at || skip(...at)) continue; g.beginPath(); g.arc(...at, 4 * k, 0, 7); g.globalAlpha = sure(q) ? 1 : .4; g.lineWidth = 3.2; g.strokeStyle = "rgba(2,7,12,.7)"; g.stroke(); g.lineWidth = 1.6; g.strokeStyle = "#B9A2FF"; g.stroke(); }
  g.globalAlpha = 1; for (const q of G.quakes.shallow) { const at = project(q.v ||= vec(q[1], q[2]), w, h); if (!at || skip(...at)) continue; g.beginPath(); g.arc(...at, (2.5 + q[3] * 2) * k, 0, 7); g.fillStyle = "#FF7A59"; g.strokeStyle = "#07111B"; g.lineWidth = 1.5; g.fill(); g.stroke(); }
}

/* radiation: the same nearly everywhere, but it changes with the Sun, so it gets a chart over time instead of a map */
function radiation() {
  const o = G.radiation.orbit, w = $("body").clientWidth - 28 || 340, h = 112, l = 26, X = t => l + (t - 2009) / 18 * (w - l - 4), Y = v => 8 + (1 - v / 15) * (h - 28), top = Math.max(...o.map(r => r[2])), now = o.at(-1), dt = d => +d.slice(0, 4) + (+d.slice(5, 7) - 1) / 12 + (+d.slice(8, 10)) / 365;
  let d = ""; o.forEach((r, i) => { d += `${i ? "L" : "M"}${X(r[0]).toFixed(1)} ${Y(r[2]).toFixed(1)}L${X(r[1]).toFixed(1)} ${Y(r[2]).toFixed(1)}`; });
  const mon = t => new Date(Date.UTC(Math.floor(t), 0, 1 + t % 1 * 365)).toLocaleDateString("en-US", { year: "numeric", month: "short", timeZone: "UTC" });
  return `<div class="blk" id="rad"><h3>Radiation ${TAG.m}</h3><div class="nums"><div><b>1.4 mSv</b>a day on open ground, early 2019</div><div><b>2.6×</b>cosmic rays inside the Space Station</div><div><b>${Math.round(now[2] / top * 100)}%</b>of the 2020 peak, mid 2026</div></div>
<div class="chart"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Cosmic-ray dose in Moon orbit from 2009 to 2026. It peaked in 2020 at ${top} centigrays a year and fell to ${now[2]} in 2026.">${[0, 5, 10, 15].map(v => `<line x1="${l}" x2="${w - 4}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(110,190,230,.16)"/><text x="${l - 5}" y="${Y(v) + 3}" text-anchor="end">${v}</text>`).join("")}${G.radiation.storms.map(s => `<line x1="${X(dt(s)).toFixed(1)}" x2="${X(dt(s)).toFixed(1)}" y1="${Y(0) - 9}" y2="${Y(0)}" stroke="#FF7A59" stroke-width="1.5"/>`).join("")}<path d="${d}" fill="none" stroke="#4C84F0" stroke-width="2" stroke-linejoin="round"/>${o.map(r => `<rect x="${X(r[0]).toFixed(1)}" y="0" width="${(X(r[1]) - X(r[0])).toFixed(1)}" height="${h - 18}" fill="transparent"><title>${mon(r[0])} to ${mon(r[1])}: ${r[2]} cGy a year</title></rect>`).join("")}${[2010, 2015, 2020, 2025].map(t => `<text x="${X(t)}" y="${h - 4}" text-anchor="middle">${t}</text>`).join("")}</svg></div>
<div class="keys"><span><i style="background:#4C84F0"></i>Cosmic rays in orbit, cGy a year</span><span><i style="background:#FF7A59"></i>Solar storms, India</span></div>
<p>Cosmic rays hit the whole Moon about equally, so there is no map to color. The dose changes over time instead: a busy Sun pushes cosmic rays away, but it also throws out storms.</p>
<details class="more"><summary>Where these numbers come from</summary><p>China's Chang'e 4 lander measured the surface dose on the far side in January and February 2019. NASA's Lunar Reconnaissance Orbiter has measured the dose in orbit since 2009, behind the equivalent of 10 cm of water. India's Chandrayaan-2 logged ${G.radiation.storms.length} clear solar storms from 2020 to 2025. A crater wall or hill blocks some of the sky, so ground beside one gets less.</p></details></div>`;
}
/* what India's lander and rover measured, shown at Chandrayaan-3 */
/* ShadowCam, NASA's camera on South Korea's Danuri orbiter: a 6 km close-up of Cabeus B (pipeline/korea.py) */
const SHC = { left: -201.701, top: 141.251, km: 6 };
function shcBlock() {
  const [x, y] = polar(S.lat, S.lon), a = (x - SHC.left) / SHC.km, b = (SHC.top - y) / SHC.km;
  if (a < 0 || a > 1 || b < 0 || b > 1) return "";
  return `<div class="blk" id="korea"><h3>What South Korea's orbiter sees here ${'<span class="tag m">measured</span>'}</h3><figure class="shc"><img src="tiles/s/shc_cabeus.webp" alt="Shadowed craters 6 km across, seen by ShadowCam" loading="lazy"><i style="left:${(a * 100).toFixed(1)}%;top:${(b * 100).toFixed(1)}%" title="This spot"></i></figure><p>ShadowCam is NASA's camera on South Korea's Danuri orbiter. This picture is 6 km across at 5 m per pixel, from images taken on 2 and 3 September 2023 at 10 am local lunar time. The camera sees light bounced off nearby slopes, so the floors of shadowed craters show detail. The dot marks this spot.</p><details class="more"><summary>Where this picture comes from</summary><p>NASA's ShadowCam archive, the 5 m controlled mosaic of Cabeus B crater. Its positions are tied to NASA's LOLA heights. The authors ask for Collins et al. 2026 in Remote Sensing to be cited. NASA's archive is public domain. The full mosaic covers about 51 by 39 km; this picture shows its middle.</p></details></div>`;
}
function indiaBlock() {
  if (S.site?.n !== "Chandrayaan-3") return ""; const go = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`, pics = G.ch3;
  return `<div class="blk" id="india"><h3>What India measured here ${TAG.m}</h3>${pics.length ? `<div class="pics">${pics.map(([i, y, d, , t]) => `<button data-pic="${i}"><img src="data/ask-first/ch3/${i}.webp" alt="${t}" loading="lazy"></button>`).join("")}</div><p>Photos by the Pragyan rover, August and September 2023. Tap one to see it larger. ©ISRO</p>` : ""}
<dl><div><dt>Hottest soil</dt><dd>355 K (82 °C) on a 6° slope facing the Sun, and 332 K (59 °C) on level ground a meter away. NASA's reading from orbit, below, averages a much wider area. ${go("https://www.isro.gov.in/India_Bags_Credit_First-Ever_In-Situ_Measurement.html", "ISRO")}</dd></div>
<div><dt>Heat flow in soil</dt><dd>0.0115 to 0.0124 W/m·K at 8 cm down, which insulates better than still air. ${go("https://doi.org/10.1038/s41598-025-91866-4", "Study, 2025")}</dd></div>
<div><dt>Soil packing</dt><dd>1.94 g/cm³, from the force needed to push the probe in. ${go("https://doi.org/10.1038/s41598-025-91866-4", "Same study")}</dd></div>
<div><dt>Electric charge above ground</dt><dd>380 to 600 electrons per cm³, at 3,000 to 8,000 K. ${go("https://www.isro.gov.in/Chandrayaan3RAMBHALP_GroundTruth.html", "ISRO")}</dd></div>
<div><dt>Soil chemistry</dt><dd>Read at 23 places within 50 m of the lander. For every 1 g of silicon there were 0.68 g of aluminum and 0.24 g of magnesium. ${go("https://doi.org/10.1038/s41586-024-07870-7", "Study, 2024")}</dd></div></dl></div>`;
}
const OX = [["Iron", "FeO", 1, 4], ["Titanium", "TiO₂", 0, 6], ["Aluminum", "Al₂O₃", 2, 8], ["Magnesium", "MgO", 3, 10], ["Calcium", "CaO", 4, 12]];
function chemistry(p) {
  const r = OX.map(([n, f, k, c]) => ({ n, f, by: [k === 1 ? p.jp : null, pick8(layerAt(G.rock, k, 360, p.lat, p.lon), b => b / (k ? 8 : 15))], us: p.lp?.[c], sd: p.lp?.[c + 1] })), f = x => x.toFixed(1);
  const both = r.flatMap(q => q.us === undefined ? [] : q.by.filter(x => x !== null).map(x => Math.abs(x - q.us) <= 2 * q.sd)), same = both.filter(Boolean).length;
  if (!both.length) return `<h4>Rock chemistry</h4><p>Japan's iron map stops at 50° north and south, and China's rock maps stop at 65°.</p>`;
  return `<h4>Rock chemistry ${chip(same > both.length / 2, `${same} of ${both.length} agree`)}</h4><table class="mini"><thead><tr><th>Percent by weight</th><th>NASA</th><th>Japan</th><th>China</th></tr></thead><tbody>${r.map(q => `<tr><th>${q.n} <small>${q.f}</small></th><td>${f(q.us)} ± ${f(q.sd)}</td>${q.by.map(x => `<td>${x === null ? "–" : f(x)}</td>`).join("")}</tr>`).join("")}</tbody></table><p>Agree means within twice NASA's stated uncertainty. NASA's values are measured, over about 150 km of ground. Japan's and China's are modeled, over about 15 km, so some difference is expected near a boundary. China's team used Japan's photos and returned samples, including Chang'e 5's.</p>`;
}
function ranks(p) {
  const g = (k) => pick8(layerAt(G.ranks, k, 90, p.lat, p.lon), b => b), rows = [["Aluminum", 0, 1, 2], ["Magnesium", 3, 4, 7], ["Thorium", 5, 6]].map(([n, ...k]) => [n, k.map(g)]), seen = rows.map(q => q[1].filter(x => x !== null)).filter(q => q.length > 1); if (!seen.length) return "";
  const same = seen.filter(q => Math.max(...q) - Math.min(...q) <= 30).length;
  return `<h4>Element ranking ${chip(same > seen.length / 2, `${same} of ${seen.length} agree`)}</h4><table class="mini"><thead><tr><th>More than this share of the Moon</th><th>NASA</th><th>Japan</th><th>India</th></tr></thead><tbody>${rows.map(([n, v]) => `<tr><th>${n}</th>${[0, 1, 2].map(j => `<td>${v[j] === null || v[j] === undefined ? "–" : v[j] + "%"}</td>`).join("")}</tr>`).join("")}</tbody></table><p>Japan's gamma-ray counts and India's X-ray readings are not exact amounts, so we compare only their order across the Moon, averaged over about 250 km. Agree means within 30 points.</p>`;
}
/* ---- published studies: matched by title to places and landing sites (pipeline/papers.py) ---- */
const esc = t => t.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function studies() {
  const by = G.papers.by, v = vec(S.lat, S.lon), far = p => Math.acos(clamp(v.dot(p.v), -1, 1)) * 1737.4, groups = [], add = (key, name) => { if (by[key] && groups.length < 3 && !groups.some(g => g[0] === key)) groups.push([key, name]); };
  if (S.site) add("@" + S.site.n, S.site.n); if (S.place) add(S.place.n, called(S.place));
  if (!S.site) for (const s of SITES) if (far(s) < 40) add("@" + s.n, s.n);
  for (const p of PLACES.filter(p => by[p.n] && far(p) < p.km / 2).sort((a, b) => a.km - b.km)) add(p.n, called(p));
  let lead = ""; if (!groups.length) { const p = PLACES.filter(p => by[p.n]).map(p => [far(p) - p.km / 2, p]).sort((a, b) => a[0] - b[0])[0]; lead = `<p>We found no study that names this spot in its title. The nearest studied place is ${esc(called(p[1]))}, about ${Math.round(p[0])} km away.</p>`; add(p[1].n, called(p[1])); }
  return `<div class="blk" id="studies"><h3>Published studies</h3>${lead}${groups.map(([k, name], i) => { const [n, ...ids] = by[k]; return `<details${i ? "" : " open"}><summary>${esc(name)}: ${n} ${n === 1 ? "study" : "studies"}</summary><ul class="papers">${ids.map(j => { const [t, first, au, year, src, id, cites] = G.papers.papers[j]; return `<li><a href="${esc(/^W\d+$/.test(id) ? "https://openalex.org/" + id : "https://doi.org/" + encodeURI(id))}" target="_blank" rel="noopener">${esc(t)}</a><span>${esc([first && first + (au > 1 ? ` and ${au - 1} other${au > 2 ? "s" : ""}` : ""), year, src].filter(Boolean).join(", "))}. Cited ${cites} time${cites === 1 ? "" : "s"}.</span></li>`; }).join("")}</ul>${n > ids.length ? `<p>Showing the most cited, plus the most cited since 2019.</p>` : ""}</details>`; }).join("")}</div>`;
}
let P;
function panel() {
  if (!G.ready) return; P = spot(); const p = P, m = p.mat, n = near(S.lat, S.lon), f = x => x.toFixed(1), has = p.tn && p.tx;
  $("where").textContent = S.site ? S.site.n : S.place ? called(S.place) : n ? called(n) : S.lon > -90 && S.lon < 90 ? "Near side" : "Far side"; $("iLat").value = S.lat.toFixed(2); $("iLon").value = S.lon.toFixed(2);
  const T = { m: '<span class="tag m">measured</span>', o: '<span class="tag o">modeled</span>', e: '<span class="tag e">estimated</span>' };
  syncPick();
  const brief = briefing();
  $("body").innerHTML = `${brief}${brief ? travels() + landing(p) : landing(p) + travels()}${europe()}${indiaBlock()}${shcBlock()}${brief ? `${studies()}<details class="blk spot"><summary>What it's like here, and how to recreate it in a chamber</summary>` : ""}
<div class="blk"><h3>Ground ${T.m}</h3><div class="nums"><div><b>${p.z < 0 ? "−" : "+"}${Math.abs(p.z).toLocaleString("en-US")} m</b>height</div><div><b>${f(p.sl)}°</b>slope across 4 km</div><div><b style="font-size:17px">${coord(S.lat, "N", "S")}<br>${coord(S.lon, "E", "W")}</b></div></div></div>
<div class="blk"><h3>Temperature ${T.m}</h3><div class="nums"><div><b>${has ? show(p.tx) : "–"}</b>${has ? C(p.tx) + " °C, hottest" : "no data"}</div><div><b>${has ? show(p.tn) : "–"}</b>${has ? C(p.tn) + " °C, coldest" : "no data"}</div><div><b id="tnow"></b><span id="tnowc"></span></div></div>
<div class="chart">${chart(p)}</div><div class="keys"><span><i style="background:#4C84F0"></i>Surface, NASA</span>${p.cn.some(x => x !== null) ? '<span><i style="background:#C08A1A"></i>Below the surface, China</span>' : ""}</div>${p.gaps ? `<p>NASA has no reading for ${p.gaps} of 24 hours here, so the true extremes may be wider.${(k => k ? ` We estimated ${k === p.gaps ? k === 1 ? "it" : "them" : `${k} of them`} from China's readings.` : "")(p.full.filter(x => x !== null).length - 24 + p.gaps)}</p>` : ""}${deep(p)}</div>
<div class="blk"><h3>Sunlight ${T.o}</h3><div class="nums"><div><b id="sun"></b>W/m² on level ground now</div><div><b id="elev"></b>Sun height now</div><div><b>${Math.round(p.noon)}</b>W/m² at noon</div></div>${Math.abs(p.lat) >= 75 ? late("polar") : ""}</div>
${radiation()}
<div class="blk"><h3>Surface material ${T.e}</h3>${m ? `<p><b>${m.kind}.</b></p><p>Confidence: <b>${m.sure}.</b> ${m.why}</p><dl><div><dt>Iron (FeO) ${p.jp === null ? T.m : T.o}</dt><dd>${f(m.fe)} wt%, ${p.jp === null ? "from NASA" : `the average of NASA's ${f(p.hd)} and Japan's ${f(p.jp)}`}</dd></div><div><dt>Titanium (TiO₂) ${T.m}</dt><dd>${f(m.ti)} ± ${f(m.tiS)} wt%</dd></div></dl>` : "<p>No composition data here.</p>"}</div>
${late("rock")}
${late("geo")}${minerals(p)}${waterBlock(p)}${late("grav")}${quakeBlock(p)}${magnet(p)}${late("radar")}${compare(p)}
<div class="blk"><h3>Recreate it in a chamber</h3><dl>
<div><dt>Temperature range ${T.m}</dt><dd>${has ? `${Math.floor(p.tn)} to ${Math.ceil(p.tx)} K (${C(p.tn)} to ${C(p.tx)} °C)` : "No data"}</dd></div>
<div><dt>Fastest change ${T.m}</dt><dd>${p.gaps > 12 ? "Too little data" : `At least ${Math.abs(p.ramp).toFixed(1)} K per Earth hour, ${p.ramp < 0 ? "cooling" : "warming"}, averaged over 30 hours`}</dd></div>
${Math.abs(p.lat) >= 75 ? late("cLamp") : `<div><dt>Lamp on the sample ${T.o}</dt><dd>0 to ${Math.round(p.noon)} W/m², solar spectrum with no air (AM0)</dd></div>
<div><dt>Light and dark ${T.o}</dt><dd>About 14.8 Earth days each</dd></div>`}
<div><dt>Radiation ${T.m}</dt><dd>About 0.32 mGy a day in silicon, read by Chang'e 4 in 2019. A vacuum chamber has none, so test electronics and seeds at a particle beam</dd></div>
${late("cRock")}
<div><dt>Soil packing ${S.site?.n === "Chandrayaan-3" ? T.m : T.e}</dt><dd>${S.site?.n === "Chandrayaan-3" ? "1.94 g/cm³, measured here by India's lander" : "About 1.6 g/cm³ in the top 30 cm and 1.7 below that, the average of Apollo 15, 16 and 17's core tubes. Not measured at this spot"}</dd></div>
<div><dt>Magnetic field ${T.o}</dt><dd>${nT(magAt(p))} nT. Earth's is over ${magAt(p) < 250 ? "100" : "50"} times stronger, so shield any test that is sensitive to it</dd></div>
${waterAt(p) === null ? "" : `<div><dt>Water in the soil ${T.o}</dt><dd>${waterAt(p) < 8 ? "Under 8" : `About ${waterAt(p)}`} parts per million. Simulant takes up water from the air, so bake it dry first</dd></div>`}
${m ? `<div><dt>Closest simulant ${T.e}</dt><dd><b>${m.sim.n}</b>, a ${m.sim.kind}. Next: ${m.next.n}.</dd></div>
<div><dt>Simulant mismatch</dt><dd>FeO ${f(m.sim.feo)} against ${f(m.fe)} here; TiO₂ ${f(m.sim.ti)} against ${f(m.ti)}; Al₂O₃ ${f(m.sim.al)} against ${f(m.al)} wt%</dd></div>` : ""}</dl>
${m ? `<p>Matched on chemistry only, among four common simulants. Grain size, glass and strength are not compared. Simulant data: ${m.sim.src}.</p>` : ""}
<div class="lim"><label>Your chamber, coldest (K)<input id="cLo" type="number" min="3" max="1000" value="${S.lim.lo}"></label><label>Your chamber, hottest (K)<input id="cHi" type="number" min="3" max="1000" value="${S.lim.hi}"></label></div><div class="verdict" id="ver" role="status">${verdict(p)}</div></div>
${brief ? "</details>" : studies()}
`;
  for (const b of $("body").querySelectorAll("[data-pic]")) b.onclick = () => { const i = +b.dataset.pic, q = G.ch3.find(r => r[0] === i), d = new Date(Date.UTC(q[1], 0, q[2])).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }); $("bigpic").src = `data/ask-first/ch3/${i}.webp`; $("bigpic").alt = q[4]; $("picsay").textContent = `${q[4]}. ${d}, ${q[3]} UTC. ©ISRO`; $("picbox").showModal(); };
  wireTravels(); wireBriefing(); { const b = $("dive"); if (b) b.onclick = () => { shown(); dive(S.site); }; }
  $("body").querySelectorAll("[data-site]").forEach(b => b.onclick = () => goSite(SITES[b.dataset.site]));
  for (const [i, k] of [["cLo", "lo"], ["cHi", "hi"]]) $(i).oninput = e => { S.lim[k] = e.target.value === "" ? NaN : +e.target.value; $("ver").textContent = verdict(P); try { localStorage.moonLim = JSON.stringify(S.lim); } catch {} };
  now();
}
function now() {
  const h = hourAt(S.lon), mm = Math.round(h * 60) % 1440; $("clock").textContent = `${String(Math.floor(mm / 60)).padStart(2, "0")}:${String(mm % 60).padStart(2, "0")}`; $("hour").value = h;
  if (!P) return; const k = tempAt(S.lat, S.lon, h), s = Math.cos(S.lat * RAD) * Math.cos((h - 12) * 15 * RAD);
  $("tnow").textContent = k === null ? "–" : show(k); $("tnowc").textContent = k === null ? "no data at this hour" : `${C(k)} °C, now`; $("sun").textContent = Math.round(SOLAR * Math.max(0, s)); $("elev").textContent = s <= 0 ? "Night" : `${Math.round(Math.asin(s) / RAD)}°`;
  const v = $("tc").viewBox.baseVal, x = 30 + h / 24 * (v.width - 34); $("tl").setAttribute("x1", x); $("tl").setAttribute("x2", x); $("td").setAttribute("visibility", k === null ? "hidden" : "visible"); if (k !== null) { $("td").setAttribute("cx", x); $("td").setAttribute("cy", 6 + (1 - k / 400) * 96); }
}
const dive = s => { if (!S.on.photo) $("tPhoto").click(); look(s.lat, s.lon, 1 + 520 / MOON); };
function goSite(s, fly = true) { if (!S.on.sites) toggle("tSites", "sites"); select(s.lat, s.lon, fly && !CLOSE[s.n], s); if (fly && CLOSE[s.n]) dive(s); }
function goPlace(p) { select(p.lat, p.lon, false, null, p); look(p.lat, p.lon, clamp(1 + p.km / 1737.4 * 2.2, sharpAt(p.lat, p.lon) ? 1.05 : 1.15, FIT)); }
function sharpAt(lat, lon) { return Math.abs(lat) > 73 || X.b.has(`${Math.floor((90 - lat) / 5.625)}_${mod(Math.floor((lon + 180) / 5.625), 64)}`); }
function select(lat, lon, fly, site = null, place = null) { S.site = site; S.place = place; S.lat = clamp(lat, -90, 90); S.lon = wrap(lon); if (fly) look(S.lat, S.lon); $("side").querySelector(".sbody").scrollTop = 0; panel(); draw(); }
function setHour(h) { S.sub = wrap(S.lon - (h - 12) * 15); if (timed()) paint(); now(); draw(); }
const still = matchMedia("(prefers-reduced-motion:reduce)"); let anim = 0;
function look(lat, lon, d = S.cam.d) { cancelAnimationFrame(anim); const a = { ...S.cam }, dl = wrap(lon - a.lon), t0 = performance.now(); lat = clamp(lat, -89.9, 89.9); if (still.matches) { S.cam.lat = lat; S.cam.lon = lon; S.cam.d = d; return draw(); }
  if (Math.min(d, a.d) < 1.034) { // a dive or a climb: height changes by equal ratios, and long trips rise over the ground between
    const p = Math.log(a.d - 1), q = Math.log(d - 1), far = Math.acos(clamp(vec(a.lat, a.lon).dot(vec(lat, lon)), -1, 1)) * .6, ease = f => f * f * (3 - 2 * f);
    const fly = t => { const f = clamp((t - t0) / 2200, 0, 1), e = ease(clamp(f * 1.35 - .175, 0, 1)); S.cam.lat = a.lat + (lat - a.lat) * e; S.cam.lon = wrap(a.lon + dl * e); S.cam.d = 1 + Math.max(Math.exp(p + (q - p) * ease(f)), far * Math.sin(Math.PI * f) ** 4); render(); if (f < 1) anim = requestAnimationFrame(fly); }; anim = requestAnimationFrame(fly); return; }
  const go = t => { const f = clamp((t - t0) / 700, 0, 1), e = f * f * (3 - 2 * f); S.cam.lat = a.lat + (lat - a.lat) * e; S.cam.lon = wrap(a.lon + dl * e); S.cam.d = a.d + (d - a.d) * e; render(); if (f < 1) anim = requestAnimationFrame(go); }; anim = requestAnimationFrame(go); }

/* ---- footpaths and wheel tracks (pipeline/travel.py) ----
   Positions are metres east and north of each lander, placed the same way as the close-up photos, so the two line up. */
const HUE = ["#F5B041", "#38B6FF", "#FF6FB5"], WAY = {}, WALK = { s: null, eva: 0, crew: null, t: 0, a: 0, b: 1, rate: 100, on: false, follow: false, hold: 0, last: 0 };
const LROCS = n => ["Gonzales et al. 2019, NASA PDS", `https://data.lroc.im-ldi.com/lroc/view_rdr/SHAPEFILE_APOLLO_${n}`], BY_CAR = "https://nssdc.gsfc.nasa.gov/planetary/lunar/apollo_lrv.html";
const TOLD = { // site: [text, source, address]
  "Apollo 11": ["There was no car on this mission. Armstrong and Aldrin walked. The thin dark line running east in the photo is the trail Armstrong left on a quick trip to Little West crater, where boots stirred up darker soil. A single bootprint is too small to see from orbit.", ...LROCS(11)],
  "Apollo 12": ["All on foot. On the second walk Conrad and Bean looped past four craters to Surveyor 3, a robot that had landed there in 1967.", ...LROCS(12)],
  "Apollo 14": ["On foot, pulling a two-wheeled cart. On the second walk Shepard and Mitchell climbed toward the rim of Cone crater and turned back close to it.", ...LROCS(14)],
  "Apollo 15": ["The first car on the Moon. We traced the drives from NASA's mission map and fitted the stops to a photo, so a line can be 50 to 100 m off between stops. The map leaves a gap around the lander, where the photo shows the real tracks as dark lines. The car's own counter read 27.8 km. A map line comes out shorter because it leaves out wheel slip and small turns.", "NASA map", "https://pds-geosciences.wustl.edu/lunar/urn-nasa-pds-a15lsrp_soil_mechanics/document/", "Distance", BY_CAR],
  "Apollo 16": ["We traced the drives from NASA's mission map and fitted them to craters in a photo, so a line can be 50 to 100 m off between stops. The map leaves a gap around the lander, where the photo shows the real tracks as dark lines. The car's own counter read 26.7 km. A map line comes out shorter because it leaves out wheel slip and small turns.", "NASA map", "https://pds-geosciences.wustl.edu/lunar/urn-nasa-pds-a16lsrp_soil_mechanics/document/", "Distance", BY_CAR],
  "Apollo 17": ["The longest drives of Apollo, up to 7.6 km from the lander. Scientists rebuilt them from the astronauts' photos and pictures from orbit. Near the lander a line can sit about 25 m from the tracks you see in the photo. The car's own counter read 35.9 km. A map line comes out shorter because it leaves out wheel slip and small turns.", "Haase et al. 2019, USGS", "https://astrogeology.usgs.gov/search/map/moon_apollo_17_lroc_nac_landing_site_orthomosaic_50cm", "Distance", BY_CAR],
  "Chang'e 3": ["China's first Moon rover, Yutu, drove about 115 m before its wheels stopped working in January 2014. We traced its path from a published map.", "Map: Ling et al. 2015", "https://doi.org/10.1038/ncomms9880", "Distance: Di et al. 2020", "https://doi.org/10.1080/10095020.2020.1718002"],
  "Chang'e 4": ["Yutu-2 is the longest-working rover on the Moon. This path runs from the landing in January 2019 to March 2023.", "Roncoroni et al. 2024", "https://doi.org/10.1038/s41597-023-02887-2"],
  "Luna 17": ["Lunokhod 1, the first rover on another world, left from here in November 1970 and drove about 10 km in ten months. It stopped 2.4 km to the north. Only that stopping place is marked, because we don't have its route yet.", "Position: NASA LROC, 2016", "https://lroc.im-ldi.com/images/938"],
  "Luna 21": ["The Soviet rover Lunokhod 2 drove 39 km from here between January and May 1973, farther than any other robot on the Moon. Scientists have worked out exactly where it was on the dates marked. We joined those places with straight dashed lines, so the real track wanders between them.", "Karachevtseva et al. 2017", "https://doi.org/10.1016/j.icarus.2016.05.021"],
  "Chandrayaan-3": ["India's Pragyan rover drove about 100 m here in 2023: south to a small crater, back past the lander, then west to another. The maps of its path can't be copied without permission, so we describe it instead of drawing it.", "Stooke 2025", "https://www.hou.usra.edu/meetings/lpsc2025/pdf/1025.pdf"] };
const away = (s, x, y) => vec(s.lat + y / MOON / RAD, s.lon + x / MOON / RAD / Math.cos(s.lat * RAD));
const far = m => m < 995 ? `${Math.round(m / 5) * 5} m` : `${(m / 1000).toFixed(1)} km`, spell = t => { const m = Math.round(t / 60), h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : `${m} min`; };

function trails(found) { // called once the files are in
  for (const [n, w] of Object.entries(found)) { const s = SITES.find(x => x.n === n); if (!s) continue; WAY[n] = w; w.reach = 0; const box = w.box = [0, 0, 0, 0], who = [...new Set(w.paths.map(p => p.by))], grow = (x, y) => { w.reach = Math.max(w.reach, Math.hypot(x, y)); box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); };
    for (const p of w.paths) { p.hue = HUE[p.on === "rover" ? p.eva - 1 : who.indexOf(p.by)]; p.v = []; for (let i = 0; i < p.p.length; i += 2) { grow(p.p[i], p.p[i + 1]); p.v.push(away(s, p.p[i], p.p[i + 1])); } }
    for (const q of [...w.stops, ...w.gear]) { grow(q.x, q.y); q.v = away(s, q.x, q.y); } }
}
/* where someone is at time t: rows are [second, east, north, note] */
function rowAt(rows, t) { let a = 0, b = rows.length - 1; if (t < rows[0][0]) return -1; while (a < b) { const m = (a + b + 1) >> 1; if (rows[m][0] <= t) a = m; else b = m - 1; } return a; }
function placeAt(rows, t) { const i = rowAt(rows, t); if (i < 0) return [rows[0][1], rows[0][2]]; const p = rows[i], q = rows[i + 1]; if (!q) return [p[1], p[2]]; const f = q[0] > p[0] ? (t - p[0]) / (q[0] - p[0]) : 0; return [p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]; }

let FRAME = 0;
function trail(w, h, boxes, hit, skip) { // skip(x, y): under the control panel
  FRAME++;
  const c = $("trail"), g = c.getContext("2d"), r = R.getPixelRatio(); if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); }
  g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h); if (!S.on.trail) return;
  const up = (S.cam.d - 1) * MOON, scale = h / 2 / Math.tan(cam.fov / 2 * RAD) / up, eye = vec(S.cam.lat, S.cam.lon), M = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements;
  const to = v => { const k = M[3] * v.x + M[7] * v.y + M[11] * v.z + M[15]; return [((M[0] * v.x + M[4] * v.y + M[8] * v.z + M[12]) / k + 1) / 2 * w, (1 - (M[1] * v.x + M[5] * v.y + M[9] * v.z + M[13]) / k) / 2 * h]; };
  g.lineJoin = g.lineCap = "round"; g.font = '500 11px "IBM Plex Sans",system-ui,sans-serif'; g.textBaseline = "middle";
  const wide = up < 1500 ? 1.5 : 2, line = (pts, hue, dash, a) => { if (pts.length < 2) return; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.setLineDash(dash ? [6, 6] : []); g.globalAlpha = a; g.strokeStyle = "rgba(2,7,12,.7)"; g.lineWidth = wide + 2.2; g.stroke(); g.strokeStyle = hue; g.lineWidth = wide; g.stroke(); g.setLineDash([]); g.globalAlpha = 1; };
  const say = (t, x, y, ink = "#EAF4FB") => { g.lineWidth = 3; g.strokeStyle = "rgba(2,7,12,.85)"; g.strokeText(t, x, y); g.fillStyle = ink; g.fillText(t, x, y); };
  for (const [n, k] of Object.entries(WAY)) { const s = SITES.find(x => x.n === n), gap = Math.acos(clamp(eye.dot(s.v), -1, 1)) * MOON; if (k.reach * scale < 16 || gap > k.reach + up * 1.6 || up > 4e5) continue;
    const live = WALK.s === s && WALK.crew;
    if (live) for (const p of WALK.crew) { const at = p.rows.map((q, i) => p.xy[i] ||= away(s, q[1], q[2])).map(to), i = rowAt(p.rows, WALK.t); line(at, p.hue, false, .28); if (i >= 0) line([...at.slice(0, i + 1), to(away(s, ...placeAt(p.rows, WALK.t)))], p.hue, false, 1); }
    else for (const p of k.paths) line(p.v.map(to), p.hue, p.sure === "e", 1);
    for (const q of [...k.stops, ...k.gear]) if (q.far || scale >= 1.1 || k.stops.includes(q)) { const [x, y] = to(q.v); boxes.push([x, y, 5]); }
    for (const [q, stop] of [...k.gear.filter(q => q.far).map(q => [q, false]), ...k.stops.map(q => [q, true]), ...k.gear.filter(q => !q.far).map(q => [q, false])]) { if (!stop && scale < 1.1 && !q.far) continue; const [x, y] = to(q.v); if (x < 0 || y < 0 || x > w || y > h || skip(x, y)) continue;
      if (stop) q.at = [x, y, FRAME]; const lit = S.stop?.n === q.n && S.site === s; g.beginPath(); if (stop || lit) g.arc(x, y, lit ? 6 : 4, 0, 7); else g.rect(x - 3, y - 3, 6, 6); g.fillStyle = lit ? "#4FD1FF" : stop ? "#07111B" : "#EAF4FB"; g.strokeStyle = stop ? "#EAF4FB" : "#07111B"; g.lineWidth = stop ? 1.6 : 1; g.fill(); g.stroke();
      const hw = g.measureText(q.n).width / 2 + 3, side = [1, -1].find(d => { const m = x + d * (hw + 9); return m - hw > 0 && m + hw < w && !hit(m, y, hw) && !skip(m - hw, y); }); if (!side) continue; const m = x + side * (hw + 9); boxes.push([m, y, hw]); g.textAlign = "center"; say(q.n, m, y); }
    if (live) for (const p of WALK.crew) { const [x, y] = to(away(s, ...placeAt(p.rows, WALK.t))); g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.fillStyle = p.hue; g.strokeStyle = "#07111B"; g.lineWidth = 2; g.fill(); g.stroke(); const other = WALK.crew.find(q => q !== p), dy = other && y > to(away(s, ...placeAt(other.rows, WALK.t)))[1] ? 17 : -17; g.textAlign = "center"; g.font = '600 12px "IBM Plex Sans",system-ui,sans-serif'; say(p.by, x, y + dy, p.hue); }
  }
}

/* ---- Apollo briefings (site/data/missions.json): what the crew came for, the highlights, every stop and NASA's own logs ---- */
const stopOf = (s, n) => n?.[0] === "@" ? (q => ({ n, v: q.v, x: 0, y: Math.acos(clamp(q.v.dot(s.v), -1, 1)) * MOON }))(SITES.find(q => q.n === n.slice(1))) : n && [...(WAY[s.n]?.stops || []), ...(WAY[s.n]?.gear || [])].find(q => q.n === n);
function briefing() {
  const s = S.site, m = s && G.missions[s.n]; if (!m) return ""; const go = (u, t) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`, guess = s.n === "Apollo 15" || s.n === "Apollo 16";
  return `<div class="blk" id="brief"><h3>Mission briefing</h3><p><b>${day(s.date)}.</b> ${m.goal}</p><p>${m.crew}.</p>
<div class="nums"><div><b>${m.stay}</b>on the Moon</div><div><b>${m.out}</b>outside, ${m.trips}</div><div><b>${m.kg} kg</b>of rocks and soil</div></div>
<dl class="best">${m.best.map(([k, t, u]) => `<div><dt>${k}</dt><dd>${t} ${go(u, "Source")}</dd></div>`).join("")}</dl></div>
<div class="blk" id="stops"><h3>${m.stops.some(q => q[0]?.startsWith("Station")) ? "Station by station" : "Stop by stop"}</h3><div>${m.stops.map(([n, name, min, t, u], i) => { const q = stopOf(s, n), no = n?.startsWith("Station") ? n.slice(8) : ""; return `<details data-stop="${i}"><summary><span>${no ? `<b>${no.replace("'", "′")}</b> ` : ""}${name}</span><span>${min ? `${min} min` : ""}</span></summary><p>${t}${q ? ` This stop is ${far(Math.hypot(q.x, q.y))} from the lander${guess ? ", give or take 100 m" : ""}.` : ""}</p><div class="acts">${q ? `<button data-see="${i}">Show on the Moon</button>` : ""}${go(u, "Read the log for this stop")}</div></details>`; }).join("")}</div>
<p>Tap a stop here or on the Moon. ${m.stops.some(q => q[2]) ? s.n === "Apollo 12" ? "Times are rounded, from the mission journal. " : `Times come from ${go("https://ntrs.nasa.gov/citations/20010008244", "NASA's timeline")}. ` : ""}Distances are straight lines on our map.</p></div>
<div class="blk" id="logs"><h3>Mission logs</h3><dl>${m.links.map(([k, t, u]) => `<div><dt>${go(u, k)}</dt><dd>${t}</dd></div>`).join("")}</dl></div>`;
}
function wireBriefing() {
  const s = S.site; S.stop = null; if (!$("stops")) return; const m = G.missions[s.n];
  $("stops").querySelectorAll("details").forEach((d, i) => d.ontoggle = () => { const q = stopOf(s, m.stops[i][0]); if (d.open) { $("stops").querySelectorAll("details[open]").forEach(o => { if (o !== d) o.open = false; }); S.stop = q; } else if (S.stop === q || S.stop?.n === q?.n) S.stop = null; draw(); });
  $("stops").querySelectorAll("[data-see]").forEach(b => b.onclick = () => { const q = stopOf(s, m.stops[b.dataset.see][0]); halt(true); shown(); seeTrails(); if (!S.on.photo) $("tPhoto").click(); const d = Math.hypot(q.x, q.y); look(Math.asin(q.v.y) / RAD, Math.atan2(-q.v.z, q.v.x) / RAD, 1 + Math.max(420, 330 * (d / 400) ** 1.35) / MOON); });
}
/* a stop marker on the globe: [site, stop] */
function stopAt(x, y) { let best = null, d = 12; if (S.on.trail) for (const [n, w] of Object.entries(WAY)) if (G.missions?.[n]) for (const q of w.stops) if (q.at?.[2] === FRAME) { const e = Math.hypot(q.at[0] - x, q.at[1] - y); if (e < d) { d = e; best = [SITES.find(s => s.n === n), q]; } } return best; }
function openStop([s, q]) { const i = G.missions[s.n].stops.findIndex(k => k[0] === q.n); if (S.site !== s) goSite(s, false); const d = $("stops").querySelector(`[data-stop="${i}"]`); if (!d) return; d.open = true; d.scrollIntoView({ block: "center", behavior: still.matches ? "auto" : "smooth" }); }

/* ---- the block in the side panel ---- */
function travels() {
  const s = S.site, say = s && TOLD[s.n], w = s && WAY[s.n]; if (!say) return ""; const paths = w?.paths || [], foot = paths.some(p => p.t), evas = [...new Set(paths.map(p => p.eva))], est = paths.some(p => p.sure === "e");
  const rows = paths.map(p => { const at = w.stops.filter(q => q.eva === p.eva).map(q => q.n.replace("Station ", "")), name = p.on === "rover" ? `<b>Drive ${p.eva}</b>${at.length ? `, station${at.length > 1 ? "s" : ""} ${at.join(", ")}` : ""}` : `<b>${p.by}</b>${evas.length > 1 ? `, walk ${p.eva}` : ""}`;
    return `<li><svg viewBox="0 0 22 8" aria-hidden="true"><path d="M1 4H21" stroke="${p.hue}" stroke-width="2.5" ${p.sure === "e" ? 'stroke-dasharray="5 4"' : ""}/></svg><span>${name}</span><span>${far(p.km * 1000)}${p.t ? ` in ${spell(p.t[1] - p.t[0])}` : ""}</span></li>`; }).join("");
  const src = []; for (let i = 1; i < say.length; i += 2) src.push(`<a href="${say[i + 1]}">${say[i]}</a>`);
  return `<div class="blk" id="travels"><h3>${s.crew ? "Where they went" : "Where the rover went"} ${paths.length ? est ? TAG.e : TAG.o : ""}</h3><p>${say[0]}</p>${rows ? `<ul class="ways">${rows}</ul>` : ""}
${w ? `<div class="acts">${foot ? evas.map(e => `<button data-walk="${e}">Play ${evas.length > 1 ? `walk ${e}` : "the walk"}</button>`).join("") : ""}<button id="whole">${paths.length ? "See the whole route" : "See where it stopped"}</button></div>` : ""}
<div id="walk" hidden><div class="row"><span><b id="wAt"></b> <span id="wOf"></span></span><span class="acts"><button id="wGo">Pause</button><button id="wX">Close</button></span></div><input id="wT" type="range" step="1" aria-label="Time since the walk began"><div id="says" aria-live="off"></div><p>NASA's notes, made from the film, photos and radio log. We spelled out the abbreviations.</p></div>
<p>${src.join(" · ")}</p></div>`;
}
function wireTravels() {
  halt(true); const s = S.site, w = s && WAY[s.n]; if (!w || !$("travels")) return;
  $("whole").onclick = () => { halt(true); shown(); seeTrails(); whole(s); };
  $("travels").querySelectorAll("[data-walk]").forEach(b => b.onclick = () => begin(s, +b.dataset.walk));
  $("wGo").onclick = () => WALK.on ? halt() : go(); $("wX").onclick = () => halt(true); $("wT").oninput = e => { WALK.t = +e.target.value; WALK.follow = true; if (!WALK.on) chase(1); told(); draw(); };
}
const shown = () => { if (innerWidth <= 960) $("stage").scrollIntoView({ block: "start", behavior: still.matches ? "auto" : "smooth" }); }; // on a phone the globe is above the panel
const seeTrails = () => { if (!S.on.trail) toggle("tTrail", "trail"); };
function whole(s) { const [x0, y0, x1, y1] = WAY[s.n].box, c = $("gl"), w = c.clientWidth - (innerWidth > 960 ? PANEL : 0), h = c.clientHeight, k = 2 * Math.tan(cam.fov / 2 * RAD), up = Math.max(350, (y1 - y0) / k, (x1 - x0) / k * h / w) * 1.3; if (!S.on.photo) $("tPhoto").click(); const x = (x0 + x1) / 2, y = (y0 + y1) / 2; look(s.lat + y / MOON / RAD, s.lon + x / MOON / RAD / Math.cos(s.lat * RAD), 1 + up / MOON); }
async function begin(s, eva) {
  halt(true); const no = CLOSE[s.n][0]; let all; try { all = WAY[s.n].steps ||= await fetch(`data/steps/${no}.json`).then(r => { if (!r.ok) throw Error(); return r.json(); }); } catch { $("walk").hidden = false; $("says").textContent = "The walk didn't load. Press Play again to retry."; return; }
  if (S.site !== s) return; const crew = all.filter(p => p.eva === eva).map(p => ({ by: p.by, rows: p.p, xy: [], hue: WAY[s.n].paths.find(q => q.by === p.by).hue, notes: p.p.filter(q => q[3]) }));
  const a = Math.min(...crew.map(p => p.rows[0][0])), b = Math.max(...crew.map(p => p.rows.at(-1)[0])); Object.assign(WALK, { s, eva, crew, a, b, t: a, rate: Math.round((b - a) / 90 / 10) * 10 });
  $("wT").min = a; $("wT").max = b; $("walk").hidden = false; $("travels").querySelectorAll("[data-walk]").forEach(q => q.setAttribute("aria-pressed", +q.dataset.walk === eva)); seeTrails(); shown(); go();
}
function go() { const { s } = WALK; if (!s) return; if (WALK.t >= WALK.b) WALK.t = WALK.a; const close = Math.acos(clamp(vec(S.cam.lat, S.cam.lon).dot(s.v), -1, 1)) * MOON < WAY[s.n].reach + 800 && (S.cam.d - 1) * MOON < 4000 && S.on.photo; if (!close) dive(s); WALK.on = WALK.follow = true; WALK.last = 0; WALK.hold = performance.now() + (close || still.matches ? 0 : 2300); $("wGo").textContent = "Pause"; told(); requestAnimationFrame(step); }
function halt(drop) { WALK.on = false; if (drop) { WALK.s = WALK.crew = null; const w = $("walk"); if (w) { w.hidden = true; $("travels").querySelectorAll("[data-walk]").forEach(q => q.setAttribute("aria-pressed", false)); } draw(); } if ($("wGo")) $("wGo").textContent = "Play"; }
function step(now) { if (!WALK.on) return; const dt = WALK.last ? Math.min(.1, (now - WALK.last) / 1000) : 0; WALK.last = now; if (now > WALK.hold) { WALK.t = Math.min(WALK.b, WALK.t + dt * WALK.rate); chase(1 - Math.exp(-dt * 1.6)); told(); if (WALK.t >= WALK.b) halt(); } draw(); requestAnimationFrame(step); }
function chase(k) { // keep both walkers in view, until the reader moves the globe
  if (!WALK.follow || !WALK.crew) return; const { s } = WALK, at = WALK.crew.map(p => placeAt(p.rows, WALK.t)), x = at.reduce((a, q) => a + q[0], 0) / at.length, y = at.reduce((a, q) => a + q[1], 0) / at.length, gap = at.length > 1 ? Math.hypot(at[0][0] - at[1][0], at[0][1] - at[1][1]) : 0;
  const lat = s.lat + y / MOON / RAD, lon = s.lon + x / MOON / RAD / Math.cos(s.lat * RAD), scale = $("gl").clientHeight / 2 / Math.tan(cam.fov / 2 * RAD) / ((S.cam.d - 1) * MOON), off = Math.hypot((lat - S.cam.lat) * RAD, wrap(lon - S.cam.lon) * RAD * Math.cos(lat * RAD)) * MOON * scale; if (still.matches) { if (off < $("gl").clientHeight * .3) return; k = 1; }
  cancelAnimationFrame(anim); S.cam.lat += (lat - S.cam.lat) * k; S.cam.lon = wrap(S.cam.lon + wrap(lon - S.cam.lon) * k); const want = Math.max(lowest(), 1 + Math.max(340, gap * 2.2) / MOON); S.cam.d += (want - S.cam.d) * k; S.cam.d = Math.max(S.cam.d, lowest());
}
function told() { if (!WALK.crew || !$("wAt")) return; $("wT").value = WALK.t; $("wAt").textContent = `${spell(WALK.t - WALK.a)} in`; $("wOf").textContent = `of ${spell(WALK.b - WALK.a)}, sped up ${WALK.rate} times`; $("wT").setAttribute("aria-valuetext", spell(WALK.t - WALK.a));
  const box = $("says"), key = WALK.crew.map(p => rowAt(p.notes, WALK.t)).join(); if (box.dataset.key === key && box.childElementCount) return; box.dataset.key = key; box.replaceChildren(...WALK.crew.map(p => { const i = rowAt(p.notes, WALK.t), d = document.createElement("div"), dot = document.createElement("i"), t = document.createElement("span"), b = document.createElement("b"); dot.style.background = p.hue; b.textContent = p.by; t.append(b, i < 0 ? " is still inside" : i === p.notes.length - 1 && WALK.t > p.rows.at(-1)[0] + 60 ? " is back inside" : ` ${p.notes[i][3]}`); d.append(dot, t); return d; })); }
for (const e of ["pointerdown", "wheel", "keydown"]) $("gl").addEventListener(e, () => { WALK.follow = false; }, { passive: true });

/* ---- input ---- */
function pick(x, y) { const b = $("gl").getBoundingClientRect(), r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), cam); const p = r.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(), 1), new THREE.Vector3()); return p && [Math.asin(clamp(p.y, -1, 1)) / RAD, Math.atan2(-p.z, p.x) / RAD]; }
const ptr = new Map(); let FIT = 3.4, moved = 0, pinch = 0; const gl = $("gl"), zoom = f => { S.cam.d = clamp(1 + (S.cam.d - 1) * f, lowest(), 6); draw(); };
gl.onpointerdown = e => { cancelAnimationFrame(anim); gl.setPointerCapture(e.pointerId); if (!ptr.size) moved = 0; ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; };
gl.onpointermove = e => { const o = ptr.get(e.pointerId); if (!o) { const q = R && pick(e.clientX, e.clientY); $("telem").textContent = q ? `${coord(q[0], "N", "S")}  ${coord(q[1], "E", "W")}${S.layer && G.ready ? (v => v && `  ${v}`)(readout(...q)) : ""}` : ""; const b = gl.getBoundingClientRect(), s = siteAt(e.clientX - b.left, e.clientY - b.top); gl.style.cursor = s || stopAt(e.clientX - b.left, e.clientY - b.top) ? "pointer" : ""; if (s !== S.hover) { S.hover = s; draw(); } return; } const dx = e.clientX - o[0], dy = e.clientY - o[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; } const k = (S.cam.d - 1) * 40 / gl.clientHeight; S.cam.lon = wrap(S.cam.lon - dx * k / Math.max(.25, Math.cos(S.cam.lat * RAD))); S.cam.lat = clamp(S.cam.lat + dy * k, -89.9, 89.9); S.cam.d = Math.max(S.cam.d, lowest()); draw(); };
gl.onpointerup = e => { const one = ptr.size === 1; ptr.delete(e.pointerId); if (one && moved < 6 && G.ready) { const q = pick(e.clientX, e.clientY); const b = gl.getBoundingClientRect(), s = siteAt(e.clientX - b.left, e.clientY - b.top), k = stopAt(e.clientX - b.left, e.clientY - b.top); if (k) openStop(k); else if (s) goSite(s, false); else if (q) select(...q); } }; gl.onpointercancel = e => ptr.delete(e.pointerId);
gl.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -100, 100) * .0015)); }, { passive: false });
gl.onkeydown = e => { const j = Math.min(5, (S.cam.d - 1) * 8), k = { ArrowLeft: [0, -j], ArrowRight: [0, j], ArrowUp: [j, 0], ArrowDown: [-j, 0] }[e.key]; if (k) { S.cam.lat = clamp(S.cam.lat + k[0], -89, 89); S.cam.lon = wrap(S.cam.lon + k[1]); S.cam.d = Math.max(S.cam.d, lowest()); draw(); } else if (e.key === "+" || e.key === "=") zoom(.85); else if (e.key === "-") zoom(1.18); else if (e.key === "Enter" && G.ready) select(S.cam.lat, S.cam.lon); else return; e.preventDefault(); };
document.querySelectorAll("[data-layer]").forEach(b => b.onclick = () => setLayer(b.dataset.layer)); document.querySelectorAll("[data-go]").forEach(b => b.onclick = () => look(...b.dataset.go.split(",").map(Number), FIT));
function toggle(i, k) { S.on[k] = !S.on[k]; $(i).setAttribute("aria-pressed", S.on[k]); if (k === "sites") $("siteKey").hidden = !S.on[k]; if (k === "quakes") $("quakenote").hidden = !S.on[k]; draw(); }
$("body").addEventListener("toggle", e => { const k = e.target.dataset?.fold; if (k) e.target.open ? S.open.add(k) : S.open.delete(k); }, true);
$("body").addEventListener("click", e => { if (!e.target.closest("[data-quakes]")) return; if (!S.on.quakes) toggle("tQuakes", "quakes"); shown(); look(S.lat, S.lon, FIT); });
for (const [i, k] of [["tSites", "sites"], ["tPhoto", "photo"], ["tSun", "sun"], ["tRelief", "relief"], ["tNames", "names"], ["tTrail", "trail"], ["tQuakes", "quakes"]]) $(i).onclick = () => toggle(i, k);
for (const k in NATION) { const d = document.createElement("span"), i = document.createElement("i"); i.style.background = NATION[k][1]; d.append(i, NATION[k][0]); $("nations").append(d); }
for (const [k, t] of [["landing", "Moon landings"], ...KINDS]) $("pickKind").append(new Option(t, k));
/* the two switches: hide the controls on the left or the spot panel on the right, and remember the choice */
let PANELS = {}; try { PANELS = JSON.parse(localStorage.moonPanels || "{}"); } catch {}
const showPanels = () => { const e = document.querySelector(".eye"); e.classList.toggle("no-left", PANELS.left === false); e.classList.toggle("no-right", PANELS.right === false); $("tLeft").checked = PANELS.left !== false; $("tRight").checked = PANELS.right !== false; };
for (const [i, k] of [["tLeft", "left"], ["tRight", "right"]]) $(i).onchange = e => { PANELS[k] = e.target.checked; try { localStorage.moonPanels = JSON.stringify(PANELS); } catch {} showPanels(); };
showPanels();
function fill(k) {
  const el = $("pickName"); if (el.dataset.k === k) return; el.dataset.k = k; $("pickKind").value = k;
  const g = (label, list) => { const o = document.createElement("optgroup"); o.label = label; o.append(...list); return o; }, kids = [new Option("Choose one…", "")];
  if (k === "landing") for (const [t, c] of [["Crewed", 1], ["Robotic", 0]]) kids.push(g(t, SITES.flatMap((s, i) => s.crew === c ? [new Option(`${s.n}, ${s.date.slice(0, 4)}`, i)] : [])));
  else { const list = PLACES.map((p, i) => [p, i]).filter(([p]) => kindOf(p) === k).sort((a, b) => a[0].n.localeCompare(b[0].n)), opt = ([p, i]) => new Option(`${called(p)}, ${Math.round(p.km) || 1} km`, i);
    if (k !== "crater") kids.push(...list.map(opt)); else { const by = new Map(); for (const x of list) { const c = x[0].n.normalize("NFD")[0].toUpperCase(); by.has(c) ? by.get(c).push(x) : by.set(c, [x]); } for (const [c, l] of by) kids.push(g(c, l.map(opt))); } }
  el.replaceChildren(...kids);
}
function syncPick() { if (S.site) { fill("landing"); $("pickName").value = SITES.indexOf(S.site); } else if (S.place) { fill(kindOf(S.place)); $("pickName").value = PLACES.indexOf(S.place); } else $("pickName").value = ""; }
$("pickKind").onchange = e => fill(e.target.value);
$("pickName").onchange = e => { const v = e.target.value; if (v === "" || !G.ready) return; $("pickName").dataset.k === "landing" ? (CLOSE[SITES[v].n] ? goSite(SITES[v]) : goSite(SITES[v], false), CLOSE[SITES[v].n] || look(SITES[v].lat, SITES[v].lon, sharpAt(SITES[v].lat, SITES[v].lon) ? 1.08 : 1.2)) : goPlace(PLACES[v]); };
$("goto").onsubmit = e => { e.preventDefault(); const [a, b] = ["iLat", "iLon"].map(i => { const t = $(i).value.trim().toUpperCase().replace("−", "-"), n = parseFloat(t); return /[SW]\s*$/.test(t) ? -Math.abs(n) : n; }), bad = !(Math.abs(a) <= 90 && b >= -180 && b <= 360); $("gerr").hidden = !bad; $("gerr").textContent = "Use a latitude from −90 to 90 and a longitude from −180 to 360."; if (!bad && G.ready) select(a, b, true); };
$("hour").oninput = e => setHour(+e.target.value);
let timer = 0; $("play").onclick = () => { if (timer) { clearInterval(timer); timer = 0; } else timer = setInterval(() => setHour(mod(hourAt(S.lon) + .25, 24)), 120); $("play").textContent = timer ? "Pause" : "Play"; $("play").setAttribute("aria-pressed", !!timer); };
new ResizeObserver(() => { draw(); }).observe($("stage"));

/* ---- start ---- */
(async () => {
  try { initGL(); } catch (e) { $("load").textContent = "This browser can't show 3D graphics. Turn on WebGL or try another browser."; return; }
  { const c = $("gl"), w = c.clientWidth, h = c.clientHeight, room = (innerWidth > 960 ? Math.min(h, w - PANEL) : Math.min(w, h)) * .46; FIT = S.cam.d = clamp(Math.hypot(1, h / 2 / Math.tan(19 * RAD) / room), 2.5, 6); } // whole Moon in view
  let done = 0; const jobs = [["tC", "color.jpg"], ["tR", "relief.jpg"]].map(([u, f]) => tex("data/" + f).then(t => { mat.uniforms[u].value = t; draw(); }));
  for (const k of ["height", "slope", "tmin", "tmax", "feo", "temp", "ce2", ["ce2d", "ce2_diff"], ["feoJ", "feo_jp"], ["fill", "temp_fill"], "minerals", "water", "magnet", "ranks", ["deep", "deep_cn"], ["rock", "rock_cn"]].map(k => [k].flat())) jobs.push(grid(`data/${k.at(-1)}.png`).then(g => { G[k[0]] = g; }));
  jobs.push(fetch("data/lp2deg.csv").then(r => { if (!r.ok) throw Error("lp2deg"); return r.text(); }).then(t => { G.lp = t.trim().split(/\r?\n/).slice(1).map(r => r.split(",").map(Number)); }));
  for (const [k, u, f] of [["papers", "data/papers.json", x => x], ["b", "tiles/b.json", x => X.b = new Set(x)]]) jobs.push(fetch(u).then(r => { if (!r.ok) throw Error(u); return r.json(); }).then(x => { G[k] = f(x); }));
  jobs.push(Promise.all([fetch("data/travel.json").then(r => { if (!r.ok) throw Error("travel"); return r.json(); }), fetch("data/ask-first/yutu2.json").then(r => r.ok ? r.json() : {}, () => ({}))]).then(x => trails({ ...x[0], ...x[1] }))); // Yutu-2's path is left out of any public copy until its authors agree
  for (const [k, u, dflt] of [["unit", "geology.json"], ["quakes", "quakes.json"], ["radiation", "radiation.json"], ["ch3", "ask-first/ch3.json", []]]) jobs.push(fetch("data/" + u).then(r => { if (r.ok) return r.json(); if (dflt) return dflt; throw Error(u); }, e => { if (dflt) return dflt; throw e; }).then(x => { G[k] = k === "unit" ? [null, ...x] : x; })); // India's rover photos are left out of any public copy until ISRO agrees
  jobs.push(fetch("data/missions.json").then(r => { if (!r.ok) throw Error("missions"); return r.json(); }).then(x => { G.missions = x; }));
  jobs.push(fetch("data/ask-first/korea.json").then(r => r.ok ? r.json() : [], () => []).then(x => { G.korea = x; })); // left out of any public copy until its authors agree
  jobs.push(fetch("data/places.csv").then(r => { if (!r.ok) throw Error("places"); return r.text(); }).then(t => { PLACES = csv(t).slice(1).map(([kind, n, lat, lon, km, o]) => ({ kind, n, lat: +lat, lon: +lon, km: +km, o, v: vec(+lat, +lon) })); draw(); }));
  jobs.forEach(j => j.then(() => { $("load").textContent = `Loading the Moon: ${++done} of ${jobs.length} files`; }, () => {}));
  try { await Promise.all(jobs); } catch (e) { $("load").textContent = `A data file didn't load (${e.message}). Reload the page to try again.`; return; }
  for (let i = 0; i < G.temp.d.length; i++) if (!G.temp.d[i]) G.temp.d[i] = G.fill.d[i];
  G.ready = true; $("load").hidden = true; panel(); paint(); draw();
})();
}
