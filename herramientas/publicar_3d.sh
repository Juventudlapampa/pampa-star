#!/usr/bin/env bash
# Copia el juego de la versión 3D (pampa-star-3d/phaser, su repo de trabajo)
# a phaser3d/, que es lo que se publica en .../pampa-star/phaser3d/.
# Comparte assets/ y data/ con la 2D: por eso antes hay que traer la 2D a la
# 3D (git pull .. main) y correr su suite. Los tests no se copian.
set -e
cd "$(dirname "$0")/.."
( cd pampa-star-3d && bash test.sh | tail -1 | grep -q "SUITE COMPLETA VERDE" ) || { echo "la suite de la 3D no pasa: no se copia"; exit 1; }
diff -rq --strip-trailing-cr data pampa-star-3d/data >/dev/null || { echo "data/ de la 3D no es la de la 2D: traer la 2D primero"; exit 1; }
rm -rf phaser3d
cp -r pampa-star-3d/phaser phaser3d
rm -rf phaser3d/test
echo "phaser3d lista: $(grep -o 'PAMPA_VERSION = "[^"]*"' phaser3d/index.html)"
