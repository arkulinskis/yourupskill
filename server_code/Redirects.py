"""The redirector: yourupskill.com/<key> or /<alias> -> the course's address (302, counted per day).

A course's address is https://<key>.yourupskill.com/, or its own domain for the three that kept one (parapeet.com, ...).
While a course's subdomain isn't connected yet, an admin can switch the hub to send visitors to the courses'
.anvil.app addresses instead (Admin -> Courses); own-domain courses always go to their domain. The keys, aliases and
domains match client_code/catalog.py (tested).
"""
import datetime as dt

import anvil
import anvil.server
from anvil.tables import app_tables

from . import common as C

DOMAIN = "yourupskill.com"
# key: (alias, name, own domain or None, the course's .anvil.app address or None)
COURSES = {
    "powerpipes": ("sing", "PowerPipes", None, "https://powerpipes.anvil.app"),
    "parapeet": ("phrases", "Parapeet", "parapeet.com", None),
    "sayback": ("drive", "Spoken Miles", "spokenmiles.com", None),
    "topameal": ("dinner", "Topameal", "topameal.com", None),
    "twoinlove": ("love", "Twoinlove", None, "https://twoinlove.anvil.app"),
    "masterinvestor": ("invest", "Master Investor", None, "https://master-investor.anvil.app"),
    "businessbuddy": ("business", "Business Buddy", None, "https://business-buddy.anvil.app"),
    "cafguide": ("caf", "CAF Guide", None, "https://caf-guide.anvil.app"),
    "aiexpert": ("ai", "AI Expert", None, "https://aiexpert.anvil.app"),
    "qamastery": ("qa", "QA Mastery", None, "https://qa-mastery.anvil.app"),
    "jevbuddy": ("jev", "Jev Buddy", None, "https://jev-buddy.anvil.app"),
    "osinty": ("osint", "Osinty", None, "https://osinty.anvil.app"),
    "productexpert": ("product", "Product Expert", None, "https://productexpert.anvil.app"),
    "dealcraft": ("deals", "Dealcraft", None, "https://dealcraft.anvil.app"),
    "innovationlead": ("innovation", "Innovation Lead", None, "https://innovationlead.anvil.app"),
    "salesobjections": ("objections", "Sales Objections Trainer", None, "https://salesobjections.anvil.app"),
    "marguru": ("marketing", "Marguru", None, "https://marguru.anvil.app"),
    "mrbigstage": ("speaking", "MrBigStage", None, "https://mrbigstage.anvil.app"),
    "csuitecoach": ("csuite", "C-Suite Coach", None, "https://csuite-coach.anvil.app"),
}
# a course whose subdomain is not its key (innovation.yourupskill.com); same map in client_code/catalog.py
SUBDOMAIN = {"innovationlead": "innovation"}
MODES = ("subdomain", "anvil")


def mode():
    m = C.get_setting("redirect_mode", "subdomain")
    return m if m in MODES else "subdomain"


def target(key, how=None):
    alias, name, home, anvil_url = COURSES[key]
    if home:
        return "https://%s/" % home
    if (how or mode()) == "anvil" and anvil_url:
        return anvil_url + "/"
    return "https://%s.%s/" % (SUBDOMAIN.get(key, key), DOMAIN)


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
    for _key, (_alias, _name, _home, _url) in COURSES.items():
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
            for k, (alias, name, home, url) in COURSES.items()]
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
