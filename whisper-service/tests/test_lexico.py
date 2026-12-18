"""Pruebas del post-procesamiento léxico. Ejecutar desde whisper-service:
    python -m unittest discover -s tests
"""

import tempfile
import unittest
from pathlib import Path

from app.lexico import Lexico, leer_correcciones, leer_terminos
from tools.evaluar_wer import alinear, wer


class LexicoTest(unittest.TestCase):
    def setUp(self):
        self.lexico = Lexico(
            ["radiografía", "periapical", "flúor", "oclusal"],
            [("pulpa itis", "pulpitis"), ("ocluzal", "oclusal")],
        )

    def test_corrige_tildes_del_vocabulario(self):
        self.assertEqual(self.lexico.aplicar("Radiografia periapical con fluor"), "Radiografía periapical con flúor")

    def test_no_toca_palabras_fuera_del_vocabulario(self):
        self.assertEqual(self.lexico.aplicar("el paciente esta bien"), "el paciente esta bien")

    def test_aplica_correcciones_con_mayuscula_inicial(self):
        self.assertEqual(self.lexico.aplicar("Pulpa itis en pieza 36"), "Pulpitis en pieza 36")
        self.assertEqual(self.lexico.aplicar("caries ocluzal"), "caries oclusal")

    def test_correccion_respeta_palabra_completa(self):
        self.assertEqual(self.lexico.aplicar("ocluzales"), "ocluzales")

    def test_numeros_en_palabras(self):
        self.assertEqual(self.lexico.aplicar("pieza dieciocho"), "pieza 18")
        self.assertEqual(self.lexico.aplicar("pieza dieciséis y veintidós"), "pieza 16 y 22")
        self.assertEqual(self.lexico.aplicar("pieza treinta y seis"), "pieza 36")

    def test_par_de_digitos_tras_pieza(self):
        self.assertEqual(self.lexico.aplicar("pieza uno ocho oclusal"), "pieza 18 oclusal")
        self.assertEqual(self.lexico.aplicar("Diente 4.6"), "Diente 46")
        self.assertEqual(self.lexico.aplicar("pieza 2-1"), "pieza 21")

    def test_par_invalido_no_se_une(self):
        self.assertEqual(self.lexico.aplicar("pieza 1 9"), "pieza 1 9")
        self.assertEqual(self.lexico.aplicar("tomar 1 8 horas"), "tomar 1 8 horas")

    def test_texto_vacio(self):
        self.assertEqual(self.lexico.aplicar(""), "")


class ArchivosTest(unittest.TestCase):
    def test_lee_correcciones_ignorando_comentarios(self):
        with tempfile.TemporaryDirectory() as d:
            ruta = Path(d) / "c.txt"
            ruta.write_text("# comentario\n\nmal => bien\nsin flecha\n => vacio\n", encoding="utf-8")
            self.assertEqual(leer_correcciones(ruta), [("mal", "bien")])

    def test_archivos_inexistentes(self):
        self.assertEqual(leer_correcciones(Path("no-existe.txt")), [])
        self.assertEqual(leer_terminos(Path("no-existe.txt")), [])

    def test_archivos_reales_del_servicio(self):
        raiz = Path(__file__).resolve().parent.parent
        self.assertIn("oclusal", leer_terminos(raiz / "vocabulario.txt"))
        leer_correcciones(raiz / "correcciones.txt")


class WerTest(unittest.TestCase):
    def test_wer_y_sustituciones(self):
        ref = "caries oclusal pieza 18".split()
        hip = "caries ocluzal pieza 18".split()
        self.assertAlmostEqual(wer(ref, hip), 0.25)
        self.assertEqual(alinear(ref, hip)[1], [("oclusal", "ocluzal")])

    def test_wer_casos_limite(self):
        self.assertEqual(wer([], []), 0.0)
        self.assertEqual(wer([], ["x"]), 1.0)
        self.assertEqual(wer(["a", "b"], ["a", "b"]), 0.0)


if __name__ == "__main__":
    unittest.main()
