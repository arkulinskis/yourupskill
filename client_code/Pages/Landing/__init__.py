from anvil import *
import anvil.js
from anvil.js import window

from ._anvil_designer import LandingTemplate
from ... import catalog

# the four legs of the journey, everyday life first and the boardroom last (each a RepeatingPanel of Stop cards)
LEGS = (("every_panel", "everyday"), ("money_panel", "life"), ("build_panel", "tech"), ("lead_panel", "lead"))


class Landing(LandingTemplate):
    """#landing, the hub's front page: "The Journey". Seventeen courses as stops on four legs, while two 3D travellers
    on a glowing platform change outfits as you scroll (onesies -> weekend tees -> smart casual -> office wear -> suits).
    Each course card has a 3D shape floating beside it that can be clicked to toss it to the travellers' feet.
    The 3D, the scroll stages, the outfit dock and the in-page jump buttons are the JavaScript engine
    theme/assets/journey3d.js (window.YUJourney); this Form fills the stops and starts/stops the engine. Every course
    link goes through the hub's redirect (/<key>) so visits are counted."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        for name, track in LEGS:
            getattr(self, name).items = catalog.items(track)

    @handle("", "show")
    def form_show(self, **event_args):
        engine = getattr(window, "YUJourney", None)
        if engine:
            engine.start(anvil.js.get_dom_node(self.root))

    @handle("", "hide")
    def form_hide(self, **event_args):
        engine = getattr(window, "YUJourney", None)
        if engine:
            engine.stop()
