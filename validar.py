"""Ventanilla de EMPO · revisa datos.json y arma datos.js, que es lo que lee el dashboard (index.html).

Uso:
    python validar.py             revisa datos.json y, si está bien, escribe datos.js con «revisión: pendiente»
    python validar.py --aprobar   lo mismo, y marca los datos como revisados y aprobados por una persona

Si hay errores no toca datos.js: el dashboard sigue mostrando lo último que estuvo bien.
"""
import datetime
import io
import json
import re
import shutil
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
ORIGEN, DESTINO = AQUI / 'datos.json', AQUI / 'datos.js'
ETIQUETAS = ('plenaria', 'escrita', 'equipo', 'sospechoso')
VAN = ('al_dia', 'algun_atraso', 'bastante_atrasado', 'no_empiezo')
CODIGOS = re.compile(r'\bM[1-6]-AE[1-4]\b|\bP\d{2}\b|\bF-M\d-\d{2}\b')


def palabras(t):
    return len(re.findall(r'\S+', t or ''))


def revisar(d):
    err, avisos = [], []

    def texto(o, k, donde, obligatorio=True):
        v = o.get(k, '')
        if not isinstance(v, str):
            err.append(f'{donde}: «{k}» tiene que ser un texto')
            return ''
        if obligatorio and not v.strip():
            err.append(f'{donde}: falta «{k}»')
        if CODIGOS.search(v):
            err.append(f'{donde}: «{k}» muestra un código interno del curso ({CODIGOS.search(v).group(0)}); usa el nombre del tema o de la sección')
        return v

    def entero(o, k, donde, minimo=0):
        v = o.get(k)
        if not isinstance(v, int) or isinstance(v, bool) or v < minimo:
            err.append(f'{donde}: «{k}» tiene que ser un número entero desde {minimo}')
            return 0
        return v

    if not isinstance(d, dict):
        return ['datos.json tiene que ser un objeto { … }'], []
    if d.get('modo') not in ('clase', 'ensayo'):
        err.append('«modo» tiene que ser "clase" o "ensayo"')
    texto(d, 'actualizado', 'datos', obligatorio=False)
    total = entero(d, 'respuestas', 'datos', 1)
    van = d.get('como_van')
    if not isinstance(van, dict) or set(van) != set(VAN):
        err.append('«como_van» tiene que traer exactamente: ' + ', '.join(VAN))
    else:
        suma = sum(entero(van, k, 'como_van') for k in VAN)
        if suma != total:
            err.append(f'«como_van» suma {suma} y «respuestas» dice {total}: tienen que coincidir')
    entero(d, 'sin_peticion', 'datos')

    ayuda = d.get('ayuda')
    if not isinstance(ayuda, list):
        err.append('«ayuda» tiene que ser una lista')
        ayuda = []
    for i, a in enumerate(ayuda, 1):
        w = f'ayuda {i}'
        if not isinstance(a, dict):
            err.append(f'{w}: tiene que ser un objeto')
            continue
        et = a.get('etiqueta')
        if et not in ETIQUETAS:
            err.append(f'{w}: «etiqueta» tiene que ser una de: ' + ', '.join(ETIQUETAS))
        texto(a, 'grupo', w)
        entero(a, 'personas', w, 1)
        m = a.get('modulo')
        if not isinstance(m, int) or isinstance(m, bool) or not 0 <= m <= 6:
            err.append(f'{w}: «modulo» va de 1 a 6, o 0 si es del curso en general')
        texto(a, 'tema', w, obligatorio=et in ('plenaria', 'escrita'))
        if et in ('plenaria', 'escrita'):
            texto(a, 'empo', w)
            r = texto(a, 'respuesta', w, obligatorio=False)
            pasos = a.get('pasos', [])
            if not isinstance(pasos, list) or any(not isinstance(p, str) for p in pasos):
                err.append(f'{w}: «pasos» tiene que ser una lista de textos (puede ir vacía)')
                pasos = []
            for p in pasos:
                if CODIGOS.search(p):
                    err.append(f'{w}: un paso muestra un código interno del curso')
            if not r.strip() and not pasos:
                err.append(f'{w}: falta la respuesta («respuesta» o «pasos»)')
            texto(a, 'cierre', w, obligatorio=False)
            n = palabras(r) + sum(palabras(p) for p in pasos)
            if n > 90:
                avisos.append(f'{w}: la respuesta tiene {n} palabras y el máximo es 90')
            texto(a, 'prompt', w, obligatorio=False)
            texto(a, 'base', w)
            texto(a, 'cita', w)
            if a.get('auditoria') not in ('aprobado', 'corregido'):
                err.append(f'{w}: «auditoria» tiene que ser "aprobado" o "corregido"')
            texto(a, 'motivo', w, obligatorio=a.get('auditoria') == 'corregido')
        else:
            texto(a, 'nota', w)

    for k in ('gusto', 'mejorar'):
        lista = d.get(k)
        if not isinstance(lista, list):
            err.append(f'«{k}» tiene que ser una lista')
            continue
        if len(lista) > 5:
            avisos.append(f'«{k}» trae {len(lista)} temas y el máximo es 5')
        for i, o in enumerate(lista, 1):
            if not isinstance(o, dict):
                err.append(f'{k} {i}: tiene que ser un objeto')
                continue
            texto(o, 'tema', f'{k} {i}')
            entero(o, 'personas', f'{k} {i}', 1)
    eq = d.get('equipo')
    if not isinstance(eq, list) or any(not isinstance(x, str) for x in eq):
        err.append('«equipo» tiene que ser una lista de textos (puede ir vacía)')
    au = d.get('auditoria')
    if not isinstance(au, dict):
        err.append('«auditoria» tiene que ser un objeto con «revisadas» y «devueltas»')
    else:
        rev, dev = entero(au, 'revisadas', 'auditoria'), entero(au, 'devueltas', 'auditoria')
        if dev > rev:
            err.append('auditoria: «devueltas» no puede ser mayor que «revisadas»')
    return err, avisos


def main():
    aprobar = '--aprobar' in sys.argv
    if not ORIGEN.exists():
        print('ERROR: no existe', ORIGEN)
        return 1
    try:
        d = json.loads(io.open(ORIGEN, encoding='utf-8-sig').read())
    except json.JSONDecodeError as e:
        print(f'ERROR: datos.json no es un JSON válido (línea {e.lineno}, columna {e.colno}): {e.msg}')
        return 1
    err, avisos = revisar(d)
    for a in avisos:
        print('AVISO:', a)
    if err:
        for e in err:
            print('ERROR:', e)
        print(f'{len(err)} error(es). No se cambió datos.js: corrige datos.json y vuelve a ejecutar.')
        return 1
    ahora = datetime.datetime.now().strftime('%d-%m-%Y %H:%M')
    d['revisado'] = bool(aprobar)
    d['aprobado_el'] = ahora if aprobar else ''
    d['generado'] = ahora
    if not d.get('actualizado', '').strip() or d.get('modo') == 'clase':
        d['actualizado'] = ahora
    if DESTINO.exists():
        shutil.copy(DESTINO, AQUI / 'datos-anterior.js')
    cuerpo = json.dumps(d, ensure_ascii=False, indent=1).replace('</', '<\\/')
    io.open(DESTINO, 'w', encoding='utf-8', newline='\n').write(
        '// Lo escribe validar.py a partir de datos.json. No se edita a mano.\nwindow.VENTANILLA = ' + cuerpo + ';\n')
    n = len(d['ayuda'])
    print(f'OK: datos.js listo · {d["respuestas"]} respuestas · {n} grupos de ayuda · '
          + ('REVISADO Y APROBADO por una persona' if aprobar else 'revisión de una persona: pendiente'))
    return 0


if __name__ == '__main__':
    sys.exit(main())
