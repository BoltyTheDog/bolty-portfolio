Sources of the point clouds, read by `../build_points.py` and `../names.py`. Only this file is in git; nothing here is part of the website.

- `Oculus_Meta_Quest_*.stl`: "Oculus/Meta Quest 3 3D Scan/Model" by Krazy_Kid59, https://www.printables.com/model/868010, CC BY-SA 4.0. `quest3.bin` is made from it (points on its surface) and stands under the same license. The page names the author.
- `waypoints.json`: 1162 points from ENAIRE's AIP España, ENR 4.1 and ENR 4.4 (AIRAC 11/26). Drawn for looks, not for navigation.
- `terrain/`: Terrain Tiles on AWS (Mapzen, terrarium, zoom 6). `countries.geojson`: Natural Earth 1:10m, public domain.
- `paths.json`: where the other originals lie, with the keys `font` (Planet Kosmos), `radiasight` (folder with the own model of the drone, `frame_f.glb` and `parts_f.glb`), `m400` (converted from DJI's own `DJI_Matrice_400_3D_Model.stp`, https://enterprise.dji.com/matrice-400/downloads; credited on the page), `detector`, `aire` and `minisight` (own CAD), `survey` (own drone survey; `scan.bin` is a 74 m piece of it, without coordinates).
