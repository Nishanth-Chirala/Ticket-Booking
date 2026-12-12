# Theatre scheduling

Use Node 22 or 24 and run `npm ci` in both client and server. Keep the existing environment settings. Use MongoDB 6.0+ on a replica set (including Atlas) or sharded cluster. Scheduling uses transactions and a partial unique index. A standalone mongod cannot schedule shows. Configure OWNER_EMAILS for the existing platform owner. The time zone defaults to Asia/Kolkata. The existing Stripe checkout uses USD, so keep VITE_CURRENCY consistent with it.

1. An admin opens Admin → Theatres and requests each venue individually. Include the six-digit Indian PIN and optionally a Google Maps link.
2. An owner opens the same page to approve or reject requests. Venues entered directly by an owner are approved immediately. Rejected venues can be submitted again.
3. The requesting admin adds numbered screens. Every screen uses the existing fixed layout. Select a theatre, screen, shared Now Playing film, times and price under Add Shows. Submit separate batches for different prices.
4. Compare two simultaneous times on different screens. Overlapping times on the same screen must be rejected. Shows can start when the previous film ends. The runtime is captured at scheduling.
5. Visitors can change the default Hyderabad filter or select All cities. Shows created before this feature have no assigned location and remain under All cities. No records are migrated automatically.
6. Deactivation hides a theatre and blocks new bookings. Existing bookings remain valid. Reactivation restores future listings. The theatre and screen label is saved on each new show.

## Checks

Run `npm run build` and `npm run lint` in client and `node --test tests/*.test.js` in server.
For the separate database test, run these commands in server on a machine that can download and start a local MongoDB test replica set.

```sh
npm install --no-save --package-lock=false mongodb-memory-server@10
node integration/theatres.js
```

The integration script starts an isolated replica set and exercises approvals, cross-admin scheduling, concurrent submissions, city filters and deactivation. It does not access your production database. Before deploying, test checkout and confirmation emails with test credentials.
