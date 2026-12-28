# Bistro Demo · Restaurant menu management

[Local setup and architecture](README.md) · [Data model](prisma/schema.prisma) · [Integration tests](src/lib/menu-entries.test.ts)

A dish can appear on the main menu and in several group menus. When the kitchen changes the recipe, staff need to know which information to review and where the change will appear.

Bistro Demo pairs a public restaurant website with a private editing panel. Guests browse the menu, opening hours and contact details. Staff manage dishes, categories and group menus through the same Next.js application.

## What happens when a recipe changes?

1. **Edit once.** A group menu entry can reference a dish in the main catalogue. That reference keeps food information in sync. A one-off dish can instead belong to a single menu.
2. **Check the edit.** The [server action](src/app/admin/carta/actions.ts) checks administrator access, validates the submitted fields with Zod and checks allergen references.
3. **Request a fresh review.** Changing a dish name or description resets the previous dietary and allergen reviews unless staff explicitly reconfirm them. The [review logic](src/lib/food-review.ts) tracks the two decisions separately.
4. **Preserve references.** Staff can hide a dish. Deleting it while a menu still points to it is blocked.

## Two editors, one dish

Imagine two people opening the same dish. One updates the description while the other corrects the price. Saving the older form could silently undo the recipe change.

The form carries the original `updatedAt` value. The server compares it with the stored version, then includes both the ID and timestamp in the database update. This second check covers a change between reading and writing. A conflict asks the editor to reload. The trade-off is that the second editor must reapply the price change manually.

## Architecture and limits

| Layer | Implementation |
| --- | --- |
| Interface | Next.js App Router, React, TypeScript, Tailwind CSS and shadcn/ui |
| Administration | Auth.js credentials and server-side authorization |
| Persistence | Prisma and SQLite on persistent storage |
| Integrations | Optional Vercel Blob uploads and a CoverManager link with a contact fallback |

## Review the implementation

- [Action tests](src/lib/actions.test.ts) exercise authorization, publication and visibility against isolated SQLite data.
- [Menu tests](src/lib/menu-entries.test.ts) cover ownership, linked dishes, deletion rules and date boundaries.
- For a manual conflict check, open the same demo dish in two tabs, save a description in the first and submit a price change in the second. Reload and verify that the first change remains.

Run the checks described in the [local guide](README.md). Online bookings are handled externally. Point-of-sale and inventory features are outside the current scope.
