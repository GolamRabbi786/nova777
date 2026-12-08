# Nova777 support system

## User-side
- Help Center-এ সুন্দর support chat থাকবে; signed-out visitor-কে sign-in করতে বলা হবে।
- প্রতি user-এর একটি continuous support conversation, message পাঠানো, নিজের message history, unread reply ও open/closed status দেখা যাবে।
- WhatsApp button ও 01980276132 number দেখানো হবে; click করলে সঠিক international WhatsApp link খুলবে।
- Existing FAQ ও Install App সাহায্য থাকবে; mobile/desktop-এ ব্যবহারযোগ্য হবে।

## Admin-side
- Admin → Support Inbox-এ conversation search, open/closed filter, last message ও unread count দেখা যাবে।
- Admin নির্বাচিত user-এর পুরো message history পড়ে reply করতে এবং conversation close/reopen করতে পারবে।
- Admin navigation ও dashboard থেকে সহজে inbox খোলা যাবে।

## Technical details
- Lovable Cloud-এ support conversations/messages, row-level security ও secure database functions যোগ হবে। User শুধু নিজের conversation দেখতে/লিখতে পারবে; verified admin সবগুলো পরিচালনা করতে পারবে।
- Message 2,000 character-এর মধ্যে ও non-empty হতে হবে; read state ও last-message time সংরক্ষণ হবে।
- Open chat-এ স্বয়ংক্রিয় refresh থাকবে; send-এর পর সাথে সাথে নতুন message দেখা যাবে।
- WhatsApp number/link site settings-এও সেট হবে, তাই floating contact button একই নম্বর ব্যবহার করবে।

## Verification
- Message validation ও WhatsApp link-এর targeted tests চালানো হবে।
- Test user দিয়ে message পাঠানো, admin reply, unread/read, close/reopen ও অন্য user-এর access নিষেধ যাচাই হবে।
- Mobile/desktop browser check, browser errors ও project test/build status দেখা হবে।
