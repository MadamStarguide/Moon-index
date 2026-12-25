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
| Chang'e-2 microwave maps, 37 GHz | [PDS Geosciences](https://pds-geosciences.wustl.edu/missions/chang'e/index.htm), a US site | 2 files used, 3.9 GB; the full set is 24 files, about 35 GB | Public domain (PDS). The same team's [Zenodo copy](https://doi.org/10.5281/zenodo.10579014) is CC BY 4.0. Credit St. Clair, Brown, Feng, Million, Siegler, and CNSA and NAOC | In use |
| Kaguya iron map (Lemelin et al.) | [USGS Astrogeology](https://astrogeology.usgs.gov/search/map/kaguya_lunar_multiband_imager_mi_derived_feo_weight_percent_50n50s_512ppd_59mpp), a US site | 41 GB; we read about 1.5% of it | JAXA data policy: free, commercial use allowed, compatible with CC BY 4.0. Credit ©JAXA/SELENE and say what was changed | In use |
| Place names | [IAU / USGS Gazetteer](https://planetarynames.wr.usgs.gov/) | 24 MB | Public domain. Credit IAU and USGS | In use |
| Landing sites | [NASA NSSDC](https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_artifact_impacts.html) | Small table | US government work; credit NASA | In use |
| Moon Mineralogy Mapper (M3) | NASA PDS | Not checked yet | Not checked yet | Later |

## Other countries

Madam confirmed on 25 December 2026 that this is a non-commercial, open-source project that will go on GitHub. That matters because putting data files in a public repository is sharing copies of them, not just using them.

| Country | What they hold | Terms | Can it go in this project? |
|---|---|---|---|
| Japan (JAXA) | More Kaguya data, including maps of ten elements | [Free, commercial use allowed, compatible with CC BY 4.0](https://www.isas.jaxa.jp/en/researchers/data-policy/), credit required, no registration mentioned | Yes, once Madam approves downloading from JAXA's site |
| Europe (ESA) | SMART-1 camera, infrared and X-ray data | [CC BY-NC 3.0 IGO](https://cosmos.esa.int/web/esdc/terms-and-conditions): free to use and share with credit, not commercially | Yes, once Madam approves downloading from ESA's site. Keep it in its own folder with its own license notice, and remove it from any commercial use |
| India (ISRO) | Chandrayaan-2 and 3 | [Free for non-profit scientific use](https://pradan.issdc.gov.in/ch2/disclaimer.xhtml), but users may not copy the data without ISRO's permission | Not on GitHub without written permission from ISRO |
| South Korea (KASI, KARI) | Danuri gamma-ray data | [Site says all rights reserved](https://pda.kasi.re.kr/kgrs.php?lang=en); no license found | Not without written permission |

NASA instruments that flew on Indian and Korean spacecraft (M3 and Mini-RF on Chandrayaan-1, ShadowCam on Danuri) are in the PDS and can be used.

PDS terms: "Data sets archived in the PDS are in the public domain" ([PDS Geosciences FAQ](https://pds-geosciences.wustl.edu/faq.html)).

## How the page combines countries

- **Temperature** is one layer. It shows NASA's surface readings. Where NASA has a gap, the value is estimated from China's reading, shifted by the usual gap between the two at that hour and latitude (typical error 6 K). The two are never averaged, because China's comes from below the surface. The temperature plot shows both lines.
- **Iron** is one layer: the average of NASA's and Japan's maps from 50° N to 50° S, and NASA's alone beyond that. Against soil from 11 landing sites, the error (root mean square) is 2.9 wt% FeO for the average, 3.8 for NASA's map and 2.6 for Japan's.
