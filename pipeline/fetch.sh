#!/usr/bin/env bash
# Download the source files (all on US sites) into raw/ (about 6.5 GB, mostly Diviner tables and Chang'e-2 maps).
set -euo pipefail
cd "$(dirname "$0")/.."; mkdir -p raw/diviner; cd raw
get(){ [ -s "$2" ] || curl -fL --retry 3 -sS -o "$2.part" "$1" && { [ ! -e "$2.part" ] || mv "$2.part" "$2"; }; }
SVS=https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720
GEO=https://pds-geosciences.wustl.edu
D=$GEO/lro/urn-nasa-pds-lro_diviner_derived1/data_derived_gcp
for b in 90s80s 80s70s 70s60s 60s50s 50s40s 40s30s 30s20s 20s10s 10s00s 00n10n 10n20n 20n30n 30n40n 40n50n 50n60n 60n70n 70n80n 80n90n; do
  get $D/global_cumul_avg_cyl_${b}_002.tab diviner/$b.tab
done
get $GEO/missions/lunarp/reduced/ironhd.txt ironhd.txt
for e in lbl tab; do get $GEO/lunar/lp-l-grs-5-elem-abundance-v1/lp_9001/data/lpgrs_high1_elem_abundance_2deg.$e lpgrs_2deg.$e; done
for e in lbl img; do get https://imbrium.mit.edu/DATA/LOLA_GDR/CYLINDRICAL/IMG/LDEM_16.${e^^} ldem_16.$e; done
get $SVS/lroc_color_16bit_srgb_4k.tif lroc_color_16bit_srgb_4k.tif
mkdir -p poles; for f in LDEM_60S_240M LDEM_60N_240M LDEM_80S_80M LDEM_80N_80M LDEM_85S_40M LDEM_85N_40M; do
  get https://imbrium.mit.edu/DATA/LOLA_GDR/POLAR/IMG/$f.IMG poles/$f.IMG
done
mkdir -p change; for k in temp datminus; do
  get $GEO/Lunar/urn-nasa-pds-chang_e_microwave_processed/data/maps/ce2_t4_${k}_32ppd.fits change/ce2_t4_${k}_32ppd.fits
done
get https://asc-planetarynames-data.s3.us-west-2.amazonaws.com/MOON_nomenclature_center_pts.zip names.zip
[ -s kaguya_feo.npy ] || python3 ../pipeline/kaguya_feo.py
