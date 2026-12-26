"""Local repeatable tests; no network requests."""
import unittest
from source_watch import extract,explicit_deadline,needs_review,read_offers,safe_url
class SourceWatchTests(unittest.TestCase):
 def test_valid_offers(self):
  offers=read_offers()
  self.assertEqual(len(offers),46)
  self.assertEqual(len({o["id"] for o in offers}),46)
  self.assertTrue(all(safe_url(o["url"]) for o in offers))
 def test_reject_non_https_and_credentials(self):
  self.assertFalse(safe_url("http://example.org/"))
  self.assertFalse(safe_url("https://user:pw@example.org/"))
 def test_extraction(self):
  out=extract("<script>Student discount 2027 free</script><p>Student education offer expires next month.</p><footer>School discount 2026</footer>")
  self.assertEqual(out,["Student education offer expires next month."])
 def test_exact_deadline(self):
  url="https://one.google.com/offer/studentoffer8?hl=en-GB"
  lines=["Offer expires and must be redeemed by 31 December 2026."]
  self.assertEqual(explicit_deadline(url,[1],lines),"2026-12-31")
  self.assertIsNone(explicit_deadline(url,[2],lines))
  self.assertIsNone(explicit_deadline("https://example.org/offer/studentoffer8",[1],lines))
  self.assertIsNone(explicit_deadline(url,[1],lines+["Offer expires and must be redeemed by 30 December 2026"]))
 def test_review_persists_until_later_editorial_date(self):
  item={"changed_at":"2026-12-26T03:00:00Z","offer_ids":[1]}
  self.assertTrue(needs_review(item,[{"id":1,"verified":"2026-12-25"}]))
  self.assertTrue(needs_review(item,[{"id":1,"verified":"2026-12-26"}]))
  self.assertFalse(needs_review(item,[{"id":1,"verified":"2026-12-27"}]))
  self.assertFalse(needs_review({"offer_ids":[1]},[{"id":1,"verified":"2026-12-25"}]))
if __name__=="__main__":unittest.main()
