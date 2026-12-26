# Dataset check (25 December 2026)

| Data | Where | Size | Terms | Status |
|---|---|---|---|---|
| LROC WAC color photo | [NASA SVS CGI Moon Kit](https://svs.gsfc.nasa.gov/4720) | 62 MB at 4,096 px; up to 2.4 GB | NASA media, generally no US copyright; credit NASA, imply no endorsement | In use |
| LROC WAC 100 m photo mosaic | [USGS Astrogeology](https://astrogeology.usgs.gov/search/map/moon_lro_lroc_wac_global_morphology_mosaic_100m), a US site | 6 GB, read once and not kept | Public domain; cite the LROC Team, Arizona State University | In use for close-ups |
| Paper titles and citation counts | [OpenAlex](https://openalex.org/) | About 21,000 papers after cleaning | CC0. Only titles, authors, years and links are on the page, not abstracts | In use |
| LOLA height, LDEM_16 | [LOLA PDS node, MIT](https://imbrium.mit.edu/DATA/LOLA_GDR/CYLINDRICAL/IMG/) | 33 MB | Public domain (PDS) | In use |
| LOLA polar height, 240, 80 and 40 m | [LOLA PDS node, MIT](https://imbrium.mit.edu/DATA/LOLA_GDR/POLAR/IMG/) | 6 files, 700 MB | Public domain (PDS) | In use for shading above 60° latitude |
| Diviner temperature, GCP | [PDS Geosciences](https://pds-geosciences.wustl.edu/lro/urn-nasa-pds-lro_diviner_derived1/data_derived_gcp/) | 18 files, 2.8 GB | Public domain (PDS) | In use |
| Lunar Prospector iron, half degree | [PDS Geosciences special products](https://pds-geosciences.wustl.edu/missions/lunarp/reduced_special.html) | 14 MB | Free download, cite authors; not a peer-reviewed archive | In use |
| Lunar Prospector oxides with uncertainty | [PDS Geosciences](https://pds-geosciences.wustl.edu/missions/lunarp/grs_elem_abundance.html) | 10 MB | Public domain (PDS) | In use |
| Chang'e-2 microwave maps | [PDS Geosciences](https://pds-geosciences.wustl.edu/missions/chang'e/index.htm), a US site | 5 files used, about 12 GB; the full set is 24 files, about 35 GB | Public domain (PDS). The same team's [Zenodo copy](https://doi.org/10.5281/zenodo.10579014) is CC BY 4.0. Credit St. Clair, Brown, Feng, Million, Siegler, and CNSA and NAOC | In use |
| Kaguya iron map (Lemelin et al.) | [USGS Astrogeology](https://astrogeology.usgs.gov/search/map/kaguya_lunar_multiband_imager_mi_derived_feo_weight_percent_50n50s_512ppd_59mpp), a US site | 41 GB; we read about 1.5% of it | JAXA data policy: free, commercial use allowed, compatible with CC BY 4.0. Credit ©JAXA/SELENE and say what was changed | In use |
| Place names | [IAU / USGS Gazetteer](https://planetarynames.wr.usgs.gov/) | 24 MB | Public domain. Credit IAU and USGS | In use |
| Landing sites | [NASA NSSDC](https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_artifact_impacts.html) | Small table | US government work; credit NASA | In use |

## Close-up from South Korea's camera

- **ShadowCam** is NASA's camera on South Korea's Danuri orbiter. The mosaic is in NASA's PDS archive, so it is public domain. Its readme asks for Collins et al. 2026 to be cited. We copied only a 6 km piece, built by `pipeline/korea.py`, and did not copy the 321 MB file.
- **KARI's own files** (Danuri's LUTI photos, KGRS gamma-ray maps and KMAG magnetic readings) are on KARI's Planetary Data System. Its copyright notice says "All rights reserved" and forbids unauthorized copying. Madam's approval covers private copies only. Before going public, ask KARI (042-860-2114 or kpds@kari.re.kr).

## Ground, light, gravity, quakes, radar and radiation

| Layer or block | Source | Terms | Label |
|---|---|---|---|
| Polar sunlight and permanent shadow | [LOLA illumination maps](https://imbrium.mit.edu/EXTRAS/ILLUMINATION/), Mazarico et al. 2011 | Public domain (PDS) | Modeled |
| Boulders and soil | LRO Diviner rock abundance and soil temperature, [Bandfield et al. 2011](https://doi.org/10.1029/2011JE003866) | Public domain (PDS) | Modeled |
| Geologic map | [USGS Unified Geologic Map, 1:5M](https://astrogeology.usgs.gov/search/map/unified_geologic_map_of_the_moon_1_5m_2020), Fortezzo, Spudis and Harrel 2020 | CC0; cite the authors | Estimated |
| Gravity | GRAIL GRGM1200A, [NASA PDS](https://pds-geosciences.wustl.edu/missions/grail/default.htm) | Public domain | Measured |
| Crust thickness | [GRAIL Crustal Thickness Archive](https://zenodo.org/records/997347), Wieczorek et al. 2013 | BSD 3-Clause | Modeled |
| Moonquakes | [Apollo Seismic Event Catalog](https://pds-geosciences.wustl.edu/missions/apollo/seismic_event_catalog.htm), Nakamura 1979 and 2005 | Public domain (PDS) | Modeled |
| Radar | [Mini-RF global mosaic](https://pds-geosciences.wustl.edu/missions/lro/mrf.htm) | Public domain (PDS) | Measured |
| Radiation in orbit | CRaTER spectra by M. Looper, [Zenodo 22883077](https://zenodo.org/records/22883077) | CC BY 4.0 | Measured |
| Soil packing | [Apollo soil mechanics experiment S-200](https://ntrs.nasa.gov/citations/19740019219), Mitchell et al. 1974 | Public domain (NASA) | Estimated away from the sites |
| Close-up around Chandrayaan-3 | LROC photo map NAC_DTM_VIKRAMSITE1 | Public domain (PDS) | Measured |

`pipeline/more.py` builds all but the last two, and `pipeline/india.py` makes the close-up.

## Paths and tracks

| Data | Where | Terms | Status |
|---|---|---|---|
| Footpaths, Apollo 11, 12 and 14 | LROC mission shapefiles, [NASA PDS](https://data.lroc.im-ldi.com/lroc/view_rdr/SHAPEFILE_APOLLO_11), Gonzales et al. 2019 | Public domain (PDS) | In use |
| Drives, Apollo 17 | [USGS Astrogeology](https://astrogeology.usgs.gov/search/map/moon_apollo_17_lroc_nac_landing_site_orthomosaic_50cm), Haase et al. 2019 | Free to use; cite the authors | In use |
| Drives, Apollo 15 and 16 | Mission maps in the soil mechanics archives, [PDS Geosciences](https://pds-geosciences.wustl.edu/lunar/urn-nasa-pds-a15lsrp_soil_mechanics/document/) | Public domain (PDS) | Traced; estimated |
| Yutu's path | [Ling et al. 2015](https://doi.org/10.1038/ncomms9880), figure 1d | CC BY 4.0 | Traced; estimated |
| Yutu-2's path | Roncoroni et al. 2024, [Figshare 23723925](https://doi.org/10.6084/m9.figshare.23723925) | **No license stated** | On the private page only. Not in this repository |
| Lunokhod 2's route | [Karachevtseva et al. 2017](https://doi.org/10.1016/j.icarus.2016.05.021), tables 6 and 7. Madam approved reading this one paper on a Russian institute's site on 25 December 2026 | Copyrighted paper. We use only positions, dates and length | In use; the lines between places are estimated |
| Landers, parked rovers and equipment | [LROC coordinates, 2016](https://lroc.im-ldi.com/images/938), Wagner et al. 2017 | NASA-funded; positions only | In use |
| Close-ups where robots drove | LRO Narrow Angle Camera photo maps, [NASA PDS](https://data.lroc.im-ldi.com/lroc/view_rdr/NAC_DTM_CHANGE4) | Public domain (PDS) | In use |
| Pragyan's path | [Stooke 2025](https://www.hou.usra.edu/meetings/lpsc2025/pdf/1025.pdf) | No open license | Described in words, not drawn |

## Mission briefings

`site/data/missions.json` is written by hand, in our own words. Every highlight links to its source.

| Data | Where | Terms | Status |
|---|---|---|---|
| Stop times, hours outside, time on the Moon, sample weights | Orloff 2000, [Apollo by the Numbers, NASA SP-4029](https://ntrs.nasa.gov/citations/20010008244), checked against the Apollo 15, 16 and 17 mission reports | Public domain (NASA) | In use |
| What happened at each stop | [Apollo Lunar Surface Journal](https://apollojournals.org/alsj/main.html), edited by Eric M. Jones and Ken Glover | The commentary is copyrighted. We link to it, quote a few of the astronauts' words and copy none of the commentary | In use |
| Press kits, mission reports and radio transcripts | [NASA](https://www.nasa.gov/history/mission-transcripts-mercury-gemini-and-apollo/) and [NTRS](https://ntrs.nasa.gov/) | Linked, not copied | In use |

## Other countries

Madam confirmed on 25 December 2026 that this is a non-commercial, open-source project that will go on GitHub. Putting data files in a public repository is sharing copies of them, not just using them, so the terms below are read that way.

| Country | On the page | Source | Terms | Status |
|---|---|---|---|---|
| Japan | Feldspar layer and mineral shares | Kaguya mineral maps, [USGS](https://astrogeology.usgs.gov/search/map/moon_selene_kaguya_mi_derived_submicroscopic_metallic_iron_mosaic_59m) | [JAXA data policy](https://www.isas.jaxa.jp/en/researchers/data-policy/): free, commercial use allowed. Credit ©JAXA/SELENE | In use |
| Japan | Rank of aluminum, magnesium and thorium | Kaguya gamma-ray counts, [JAXA DARTS](https://data.darts.isas.jaxa.jp/pub/pds3/sln-l-grs-5-gamma-ray-map-v1.0/). Madam approved the download on 25 December 2026 | Same. Credit ISAS/JAXA | In use |
| Japan | 10 m photos near Apollo 11, 12, 14 and 15 | Kaguya Terrain Camera, [USGS](https://stac.astrogeology.usgs.gov/docs/data/moon/kaguyatc) | Same | In use |
| Japan and US | Magnetic field layer | Tsunakawa et al. 2015 coefficients, [Zenodo 13352680](https://zenodo.org/records/13352680) | CC BY 4.0 | In use |
| India | Water layer, near side | NASA's M3 on Chandrayaan-1, Li et al. 2023, [USGS PDS archive](https://astrogeology.usgs.gov/search/map/lunar_m3_water_map_pds4_archive), 34 GB, sampled | No access limits; cite the authors. Stated uncertainty 20% | In use |
| India | Rank of aluminum and magnesium | Chandrayaan-2 CLASS weight ratios by Paidi, Kanjilal and Maji, [Zenodo 25574239](https://zenodo.org/records/25574239) | MIT | In use |
| India | Radar near Cabeus crater | Chandrayaan-2 DFSAR mosaics by S. Bhiravarasu, [Zenodo 15737532](https://zenodo.org/records/15737532) | CC BY 4.0 | In use |
| India | Dates of solar storms | Chandrayaan-2 CLASS catalog, [Zenodo 20751435](https://zenodo.org/records/20751435) | CC BY 4.0 | In use |
| India | Close-up of the Chandrayaan-3 site, 28 cm per pixel | Chandrayaan-2 OHRC clip shared by R. Sinha, [Figshare 24762141](https://doi.org/10.6084/m9.figshare.24762141). ©ISRO | **No license stated** | On the private page only. Not in this repository |
| India | Seven Pragyan rover photos | Shared by R. Sinha, [Figshare 24762162](https://doi.org/10.6084/m9.figshare.24762162). ©ISRO | **No license stated** | On the private page only. Not in this repository |
| India | Readings at the Chandrayaan-3 site | ISRO pages, [Mathew et al. 2025](https://doi.org/10.1038/s41598-025-91866-4), [Vadawale et al. 2024](https://doi.org/10.1038/s41586-024-07870-7) | Facts, cited | In use |
| China | Radiation on the surface | [Zhang et al. 2020](https://doi.org/10.1126/sciadv.aaz1334), Chang'e 4 | CC BY-NC 4.0; numbers only | In use |
| China | Titanium layer and five oxides | Zhang et al. 2023, Zenodo [TiO₂](https://zenodo.org/records/7264329), [FeO](https://zenodo.org/records/7263426), [Al₂O₃](https://zenodo.org/records/7263319), [MgO](https://zenodo.org/records/7263593), [CaO](https://zenodo.org/records/7263325), 49 GB each, sampled | CC BY 4.0, and credit ©JAXA/SELENE for the photos behind them | In use |
| China | Temperature below the surface at four frequencies | Chang'e-2, [NASA PDS](https://pds-geosciences.wustl.edu/missions/chang'e/index.htm) | Public domain | In use |
| South Korea (NASA camera) | Close-up of Cabeus B crater, 5 m per pixel. ShadowCam controlled mosaic cabeusb01, [NASA PDS archive](https://pds.shadowcam.im-ldi.com/derived/cmosaic/cabeusb01/). Collins et al. 2026, [Remote Sensing](https://doi.org/10.3390/rs18030525) | Public domain (NASA PDS). Cite the authors. Only the middle 6 km is copied, by `pipeline/korea.py` | In use |
| South Korea | Danuri magnetic readings in five areas | Kim, Lee and von Frese, [Figshare 28031462](https://doi.org/10.6084/m9.figshare.28031462.v2) | **No license stated** | On the private page only. Not in this repository |
| Europe | Links to SMART-1 photos of 17 places | [ESA Science Portal](https://sci.esa.int/web/smart-1) | ©ESA. We link and copy nothing | In use |

## Before this goes public

| Who | What to ask or do | Needed? |
|---|---|---|
| H. Kim, M. Lee and R. R. B. von Frese | Permission to share the Danuri readings, or leave out `site/data/ask-first/` | **Yes** |
| A. Roncoroni and co-authors | Permission to share Yutu-2's path, or leave out `site/data/ask-first/` | **Yes** |
| ESA | SMART-1 data is [CC BY-NC 3.0 IGO](https://www.cosmos.esa.int/web/esdc/terms-and-conditions). If its photos are added, keep them in their own folder with that license, and take them out of anything sold | Only if added |
| ISRO, and R. Sinha who shared the files | Permission to share the Chandrayaan-3 close-up and the rover photos, or leave out `site/data/ask-first/`. ISRO's [terms](https://pradan.issdc.gov.in/ch2/disclaimer.xhtml) say its files may not be copied without permission. Madam approved a private copy on 26 December 2026 | **Yes** |
| KARI | [Danuri photos and maps](https://www.kari.re.kr/kpds/) state all rights reserved. None are on the page yet. Madam approved private copies on 26 December 2026; permission is needed before any release | **Yes** |
| KASI | [Danuri gamma-ray maps](https://pda.kasi.re.kr/kgrs.php?lang=en) say all rights reserved. None are used | Only if added |
| Everyone else in the tables above | Keep the credits on the page | No permission needed |

## Checks on the other countries' maps

- **Element ranks.** Japan's counts and India's ratios are not amounts. We smooth each map over about 250 km and compare its order across the Moon with NASA's Lunar Prospector. Correlations: Japan's thorium 0.88, aluminum 0.61 and magnesium 0.54; India's magnesium 0.83 and aluminum 0.69. Left out because they do not follow NASA's order: Japan's calcium and titanium.
- **Magnetic field.** The calculated map peaks at Gerasimovich (471 nT) and is strong at Reiner Gamma and Descartes, which are known magnetic places. Danuri's readings, about 100 km up, have a median of 0.64 nT against 0.39 nT from the calculated field at the same height, and follow it only loosely (correlation 0.31).
- **Minerals.** We fill narrow vertical strips that jump away from the cells beside them (5.5% of the feldspar map), then blend each cell with its neighbors. Faint stripes remain.
- **Water.** We drop everything beyond 80° latitude, where the readings sit on a constant floor. Cells with no reading stay blank.
- **China's rock chemistry.** Averaged to NASA's two-degree areas, 88% of the titanium, 78% of the iron, 91% of the aluminum, 93% of the magnesium and 89% of the calcium values are within twice NASA's stated uncertainty. NASA's magnesium and calcium are noisy, so those two maps match only loosely in pattern (correlations 0.32 and 0.19). Against soil iron from 11 landing sites, the error (root mean square) is 1.7 wt% FeO. That is not an independent test, because the team fitted the map to returned samples.
- **Iron layer.** China's iron map is shown in the panel but not averaged into the layer, because it starts from the same Kaguya photos as Japan's.

## Checks on the newer layers

- **Polar maps.** Permanent shadow sits 345 m (north) and 757 m (south) lower than the ground around it. Turned or mirrored versions of the maps do not do this, so the direction is right.
- **Radiation.** We add up the energy spectra and set the scale from the first value in figure 4 of the data's notes. Our 2020 peak of 14.7 cGy a year then matches theirs.
- **Crust.** The averages of the four models are 34, 35, 43 and 43 km, as the archive states.
- **India's radar.** It lines up with NASA's to about 2 km (same-side brightness, correlation 0.30 against 0.15 or less when flipped). The two ratios do not follow each other (0.06), and the page says so.
- **India's close-up.** We matched its shadows with NASA's photo (0.55 against 0.18 for the next best place) and moved it 16 m west and 15 m south.
- **Boulders.** The authors say differences under 0.5% mean little, so the page says "under 0.5%" instead of a figure.

## Checks on the paths

- **Apollo 11 and 14.** The footpaths lie on the trails visible in the 2011 photos.
- **Apollo 17.** Near the lander the drives are up to 25 m off the visible tracks.
- **Apollo 15 and 16.** Known places on the printed maps fell 9 to 48 m from where the photos show them. We then bent the traced lines to fit, so between those places the error is not known.
- **Stop times.** All 29 times for Apollo 15, 16 and 17 match arrival and departure in NASA's timeline. The Apollo 15 map marks a station 3, but the mission report says the crew had no time for it, so we took it off.
- **Yutu.** Our line is 121 m long against a published 115 m. In NASA's photo the parked rover's shadow falls within 1 m of its end.
- **Lunokhod 2.** Straight lines between the known places add up to 28.1 km, against 39.1 km really driven.
- **Luna 21.** We could not pick out the lander for certain, so its photo has not been moved to fit. The photo maps at the other three robot sites were 4 to 57 m off.

PDS terms: "Data sets archived in the PDS are in the public domain" ([PDS Geosciences FAQ](https://pds-geosciences.wustl.edu/faq.html)).

## How the page combines countries

- **Temperature** is one layer. It shows NASA's surface readings. Where NASA has a gap, the value is estimated from China's reading, shifted by the usual gap between the two at that hour and latitude (typical error 6 K). The two are never averaged, because China's comes from below the surface. The temperature plot shows both lines.
- **Iron** is one layer: the average of NASA's and Japan's maps from 50° N to 50° S, and NASA's alone beyond that. Against soil from 11 landing sites, the error (root mean square) is 2.9 wt% FeO for the average, 3.8 for NASA's map and 2.6 for Japan's.
