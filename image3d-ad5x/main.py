"""Image3D AD5X : lancement de l'application.

    python main.py [image]
    python main.py --controle DOSSIER      (essai automatique, voir controle.py)
"""
import sys

from PySide6.QtCore import QLocale
from PySide6.QtWidgets import QApplication

from interface import Fenetre, theme_sombre


def main() -> int:
    QLocale.setDefault(QLocale(QLocale.Language.French, QLocale.Country.France))
    app = QApplication(sys.argv)
    theme_sombre(app)
    fenetre = Fenetre()
    fenetre.show()
    if len(sys.argv) > 2 and sys.argv[1] == "--controle":
        from controle import controler
        return controler(app, fenetre, sys.argv[2])
    if len(sys.argv) > 1:               # image glissée sur l'icône du programme
        fenetre.charger(sys.argv[1])
    return app.exec()


if __name__ == "__main__":
    sys.exit(main())
