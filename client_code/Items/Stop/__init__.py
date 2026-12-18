from anvil import *

from ._anvil_designer import StopTemplate
from ... import state


class Stop(StopTemplate):
    """One stop on the landing's journey: a course card. item = a row from catalog.items(); the whole card is one link
    through the hub's redirect (/<key>), which counts the visit and sends the visitor to <key>.yourupskill.com (or the
    course's own domain). The track colours the card (t-everyday, t-life, t-tech, t-lead). "Free for now" is said once
    in the hero and at the end, not on every card."""

    def __init__(self, **properties):
        super().__init__(**properties)
        state.set_attr(self, "href", self.item["go"])
        state.set_attr(self, "data-key", self.item["key"])      # the landing's 3D engine floats this course's shape beside the card
        state.set_attr(self, "data-track", self.item["track"])
        self.classes.add("t-" + self.item["track"])
