from anvil import *

from ._anvil_designer import CourseCardTemplate
from ... import state


class CourseCard(CourseCardTemplate):
    """A course in the course list (landing and #home). item = a row from catalog.items(). The whole card is one
    link through the hub's redirect (/<key> -> <key>.yourupskill.com or the course's own domain)."""

    def __init__(self, **properties):
        super().__init__(**properties)
        state.set_attr(self, "href", self.item["go"])
        self.badge.visible = bool(self.item.get("badge"))
        self.classes.add("t-" + self.item["track"])
