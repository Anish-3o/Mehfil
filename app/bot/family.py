"""Other family members (e.g. the caregiver's brother in another city): connect with
JOIN <code>, then choose their language. They get visit summaries and missed-dose alerts.

They don't go through setup and don't become users, so these messages are
handled before the normal user flow.
"""

from app import db
from app.bot.replies import Reply
from app.bot.send import send_reply
from app.i18n import LANGUAGES, language_rows, t
from app.services import whatsapp


def handle_join(family_wa_id: str, code: str) -> None:
    caregiver = db.find_user_by_join_code(code) if code else None
    if not caregiver or caregiver["wa_id"] == family_wa_id:
        whatsapp.send_text(family_wa_id, t("en", "join_invalid"))
        return
    db.link_family(caregiver["id"], family_wa_id)
    name = caregiver.get("name") or "your family member"
    whatsapp.send_text(family_wa_id, t("en", "family_joined_family", name=name))
    send_reply(family_wa_id, Reply(
        t("en", "family_language_q"),
        list_rows=language_rows("famlang"),
        list_button=t("en", "choose_language"),
    ))
    whatsapp.send_text(caregiver["wa_id"], t(caregiver.get("language"), "family_joined_user"))


def handle_language_choice(family_wa_id: str, code: str) -> None:
    if code not in LANGUAGES:
        return
    if db.set_family_language(family_wa_id, code) == 0:
        whatsapp.send_text(family_wa_id, t("en", "family_not_linked"))
        return
    whatsapp.send_text(family_wa_id, t(code, "family_language_set", language=LANGUAGES[code][0]))
