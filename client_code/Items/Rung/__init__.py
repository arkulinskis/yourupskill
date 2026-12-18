from anvil import *
import anvil.js

from ._anvil_designer import RungTemplate
from ... import state


class Rung(RungTemplate):
    """One rung of the landing's ladder. item = a row from catalog.items(); the link goes through the hub's redirect
    (/<key>), which counts the visit and sends the visitor to <key>.yourupskill.com (or the course's own domain)."""

    def __init__(self, **properties):
        super().__init__(**properties)
        state.set_attr(self, "href", self.item["go"])
        state.set_attr(self, "aria-label", "%s, %s" % (self.item["name"], self.item["sub"]))
        tail = anvil.js.get_dom_node(self).querySelector(".yu-dot")
        if tail is not None:
            tail.textContent = str(self.item["sub_tail"])
        state.set_attr(self, "style", "--i: %s" % (int(self.item["rung"]) - 1))
