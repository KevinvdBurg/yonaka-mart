"""Tower room workshop: everything is in game_tower.py; this file only gives it a name of its own for swap.sh."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from game_tower import main
main("workshop")
