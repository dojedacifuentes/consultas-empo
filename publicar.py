"""Ventanilla de EMPO · publica en la web los datos que una persona ya revisó.

Uso:
    python publicar.py

Pregunta antes de hacer nada. Si la respuesta es SI: marca los datos como revisados (validar.py --aprobar),
guarda datos.json y datos.js en el repositorio y los sube. El sitio se actualiza solo en un minuto.
Lo ejecuta una persona, nunca la tarea de EMPO.
"""
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent


def git(*args):
    return subprocess.run(['git', '-C', str(AQUI), *args], capture_output=True, text=True, encoding='utf-8', errors='replace')


def main():
    print('Esto marca los datos como revisados por una persona y los publica en la web.')
    try:
        r = input('¿Revisaste las respuestas en el dashboard? Escribe SI para publicar: ')
    except EOFError:
        r = ''
    if r.strip().upper() not in ('SI', 'SÍ'):
        print('No se publicó nada.')
        return 1
    if subprocess.run([sys.executable, str(AQUI / 'validar.py'), '--aprobar']).returncode:
        return 1
    p = git('add', 'datos.json', 'datos.js')
    if p.returncode:
        print('ERROR en git add:', (p.stderr or p.stdout).strip())
        return 1
    if not git('status', '--porcelain', 'datos.json', 'datos.js').stdout.strip():
        print('Los datos publicados ya eran estos: no hay nada nuevo que subir.')
        return 0
    for paso in (('commit', '-m', 'Datos revisados de la Ventanilla de EMPO'), ('push',)):
        p = git(*paso)
        if p.returncode:
            print('ERROR en git ' + paso[0] + ':', (p.stderr or p.stdout).strip())
            return 1
    print('Publicado. El sitio se actualiza en un minuto.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
