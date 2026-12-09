"""The redirector: yourupskill.com/<key> or /<alias> -> https://<key>.yourupskill.com/ (302, counted per day).

While a course's subdomain isn't connected yet, an admin can switch the hub to send visitors to the courses'
.anvil.app addresses instead (Admin -> Courses). The keys and aliases match client_code/catalog.py (tested).
"""
import datetime as dt

import anvil
import anvil.server
from anvil.tables import app_tables

from . import common as C

DOMAIN = "yourupskill.com"
# key: (alias, name, the course's own .anvil.app address)
COURSES = {
    "csuitecoach": ("csuite", "C-Suite Coach", "https://csuite-coach.anvil.app"),
    "productexpert": ("product", "Product Expert", "https://productexpert.anvil.app"),
    "dealcraft": ("deals", "Dealcraft", "https://dealcraft.anvil.app"),
    "salesobjections": ("objections", "Sales Objections Trainer", "https://salesobjections.anvil.app"),
    "marguru": ("marketing", "Marguru", "https://marguru.anvil.app"),
    "mrbigstage": ("speaking", "MrBigStage", "https://mrbigstage.anvil.app"),
    "aiexpert": ("ai", "AI Expert", "https://aiexpert.anvil.app"),
    "qamastery": ("qa", "QA Mastery", "https://qa-mastery.anvil.app"),
    "osinty": ("osint", "Osinty", "https://osinty.anvil.app"),
    "jevbuddy": ("jev", "Jev Buddy", "https://jev-buddy.anvil.app"),
    "masterinvestor": ("invest", "Master Investor", "https://master-investor.anvil.app"),
    "cafguide": ("caf", "CAF Guide", "https://caf-guide.anvil.app"),
    "businessbuddy": ("business", "Business Buddy", "https://business-buddy.anvil.app"),
}
MODES = ("subdomain", "anvil")


def mode():
    m = C.get_setting("redirect_mode", "subdomain")
    return m if m in MODES else "subdomain"


def target(key, how=None):
    how = how or mode()
    if how == "anvil":
        return COURSES[key][2] + "/"
    return "https://%s.%s/" % (key, DOMAIN)


def count(key, day=None):
    day = day or C.now().date()
    r = app_tables.clicks.get(course=key, day=day)
    if r is None:
        app_tables.clicks.add_row(course=key, day=day, n=1)
    else:
        r["n"] = (r["n"] or 0) + 1


def go(key):
    """The redirect response for one course (counting never blocks the visitor)."""
    try:
        count(key)
    except Exception as e:  # noqa: BLE001 (a missing table before the schema is accepted)
        print("count failed for %s: %s" % (key, e))
    return anvil.server.HttpResponse(302, "", headers={"Location": target(key), "Cache-Control": "no-store"})


def _handler(key):
    def handler(**kw):
        return go(key)
    handler.__name__ = "go_" + key
    return handler


_route = getattr(anvil.server, "route", None)
if _route is not None:
    for _key, (_alias, _name, _url) in COURSES.items():
        _route("/" + _key)(_handler(_key))
        _route("/" + _alias)(_handler(_key))


@anvil.server.callable(require_user=True)
def admin_courses():
    """Per course: visits in the last 30 days and all time, where the hub sends people now."""
    C.require_admin()
    since = C.now().date() - dt.timedelta(days=29)
    month, total = {}, {}
    for r in app_tables.clicks.search():
        k = r["course"]
        total[k] = total.get(k, 0) + (r["n"] or 0)
        if r["day"] and r["day"] >= since:
            month[k] = month.get(k, 0) + (r["n"] or 0)
    how = mode()
    rows = [{"key": k, "name": name, "alias": alias, "month": month.get(k, 0), "total": total.get(k, 0),
             "target": target(k, how).rstrip("/").replace("https://", "")}
            for k, (alias, name, url) in COURSES.items()]
    return {"mode": how, "courses": rows, "month": sum(month.values()), "total": sum(total.values())}


@anvil.server.callable(require_user=True)
def set_redirect_mode(how):
    C.require_admin()
    if how not in MODES:
        return C.fail("Choose subdomains or .anvil.app addresses.")
    C.set_setting("redirect_mode", how)
    return C.ok(mode=how)


def month_visits():
    since = C.now().date() - dt.timedelta(days=29)
    return sum((r["n"] or 0) for r in app_tables.clicks.search() if r["day"] and r["day"] >= since)
