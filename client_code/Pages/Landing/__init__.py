from anvil import *
import anvil.js

from ._anvil_designer import LandingTemplate
from ... import catalog, state


class Landing(LandingTemplate):
    """#landing, the hub's front page: the ladder of seventeen courses (hero), short addresses, the course list with track
    filters, how the courses work, FAQ. Every course link goes through the hub's redirect (/<key>), never straight to
    the subdomain or own domain, so visits are counted and an admin can point them at the .anvil.app addresses while a subdomain
    isn't connected yet."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        self.ladder_panel.items = catalog.items()
        self._segs = {"all": self.t_all, "lead": self.t_lead, "tech": self.t_tech, "life": self.t_life,
                      "everyday": self.t_everyday}
        self._show("all")

    def _show(self, track):
        rows = catalog.items(track)
        self.course_panel.items = rows
        self.list_count.text = state.plural(len(rows), "course")
        for key, btn in self._segs.items():
            btn.role = ["seg", "on"] if key == track else ["seg"]
            state.set_control_attr(btn, "aria-pressed", "true" if key == track else "false")

    @handle("t_all", "click")
    def t_all_click(self, **event_args):
        self._show("all")

    @handle("t_lead", "click")
    def t_lead_click(self, **event_args):
        self._show("lead")

    @handle("t_tech", "click")
    def t_tech_click(self, **event_args):
        self._show("tech")

    @handle("t_life", "click")
    def t_life_click(self, **event_args):
        self._show("life")

    @handle("t_everyday", "click")
    def t_everyday_click(self, **event_args):
        self._show("everyday")

    @handle("browse_button", "click")
    def browse_button_click(self, **event_args):
        anvil.js.get_dom_node(self.courses_wrap).scrollIntoView({"behavior": "smooth", "block": "start"})
