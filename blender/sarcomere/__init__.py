"""Sarcomere models. Names match the view ids in src/sarcomere/content.ts."""
from .bridge import bridge
from .membrane import membrane
from .sarco import sarcomere

STOPS = {"sarcomere": sarcomere, "bridge": bridge, "membrane": membrane}
