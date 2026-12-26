#!/usr/bin/env python3
"""Genera las tres capturas de la landing de MediaNet para la sección «Páginas realizadas».

Uso (una sola vez, desde la carpeta del proyecto):

    pip install playwright pillow
    playwright install chromium
    python herramientas/capturar-medianet.py

Crea en la carpeta capturas/:
    medianet-inicio.webp     parte superior de la página, en escritorio
    medianet-completa.webp   la página entera de arriba abajo (se recorre al pasar el cursor)
    medianet-movil.webp      parte superior de la página, en celular

Si algún día la landing cambia, vuelve a ejecutarlo y se reemplazan las tres.
"""
import io
import sys
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'https://solar.medianet-pa.com/'
OUT = Path(__file__).resolve().parent.parent / 'capturas'
OUT.mkdir(exist_ok=True)


def guardar(png_bytes, nombre, ancho=None, calidad=82):
    img = Image.open(io.BytesIO(png_bytes)).convert('RGB')
    if ancho and img.width > ancho:
        img = img.resize((ancho, round(img.height * ancho / img.width)), Image.LANCZOS)
    destino = OUT / nombre
    img.save(destino, 'WEBP', quality=calidad, method=6)
    print(f'  {nombre}: {img.width}x{img.height}, {destino.stat().st_size // 1024} KB')


def recorrer(page):
    """Baja por toda la página para que se activen las animaciones de entrada y las imágenes diferidas."""
    alto = page.evaluate('document.documentElement.scrollHeight')
    y = 0
    while y < alto:
        page.evaluate(f'window.scrollTo(0, {y})')
        page.wait_for_timeout(220)
        y += 500
        alto = page.evaluate('document.documentElement.scrollHeight')
    page.wait_for_timeout(800)
    page.evaluate('window.scrollTo(0, 0)')
    page.wait_for_timeout(900)


with sync_playwright() as p:
    navegador = p.chromium.launch()

    print('Escritorio…')
    ctx = navegador.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
    page = ctx.new_page()
    page.goto(URL, wait_until='networkidle')
    page.wait_for_timeout(2000)
    guardar(page.screenshot(), 'medianet-inicio.webp', ancho=1440)
    recorrer(page)
    guardar(page.screenshot(full_page=True), 'medianet-completa.webp', ancho=1200, calidad=78)
    ctx.close()

    print('Celular…')
    ctx = navegador.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2,
                                is_mobile=True, has_touch=True)
    page = ctx.new_page()
    page.goto(URL, wait_until='networkidle')
    page.wait_for_timeout(2000)
    guardar(page.screenshot(), 'medianet-movil.webp', ancho=780)
    ctx.close()
    navegador.close()

print('Listo. Las capturas están en la carpeta capturas/.')
