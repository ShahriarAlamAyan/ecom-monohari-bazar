const BASE_DELIVERY=50,DISCOUNT_DELIVERY=30,FREE_DELIVERY_AT=1500,DISCOUNT_AT=1000;
const MIN_SKELETON_MS=700;
/* Wallet payments (bKash/Nagad) stay disabled, faded, and hidden from checkout until this is true */
const WALLET_PAYMENTS_ENABLED=false;
/* পণ্য শুধু Supabase থেকে আসে—কোনো ডেমো/ফেক তালিকা নেই */
let P=[];
let productsState="loading";
const SKELETON_STARTED_AT=Date.now();
const INITIAL_HASH=window.location.hash||"";
let skeletonMinPending=true;
let gridRevealDone=false;
/* Bengali category -> most frequent English category name among its products */
let categoryEnMap={};
/* Approved review summary per product id: { count, avg }. Loaded after products. */
let ratingStats={};
const $=id=>document.getElementById(id);
const bnDigits=n=>String(n).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[d]);
const en=s=>String(s).replace(/[০-৯]/g,d=>"০১২৩৪৫৬৭৮৯".indexOf(d));
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ===== LANGUAGE ===== */
const LANG_KEY="mb_lang_v1";
let lang=readStore(LANG_KEY)==="en"?"en":"bn";
/* Display text dictionary. Data values (units, payment values, statuses, stored product names) are never translated. */
const I18N={
  bn:{
    brand:"মনোহারি বাজার",
    whatsapp:"হোয়াটসঅ্যাপ",
    waAria:"হোয়াটসঅ্যাপে মেসেজ করুন",
    cart:"কার্ট",
    more:"আরও",
    allProducts:"সব পণ্য",
    menuContact:"যোগাযোগ ও ডেলিভারি",
    menuOrderSheet:"অর্ডার শিট",
    heroTitle:"আপনার প্রয়োজনের সবকিছু, এক জায়গায়",
    heroSubtitle:"চাল, ডাল, তেল, সাবান — খুঁজুন, কার্টে যোগ করুন, ঘরে বসে অর্ডার করুন।",
    searchPlaceholder:"কী খুঁজছেন? যেমন: চাল, সাবান, খাতা",
    searchAria:"পণ্য খুঁজুন",
    searchButton:"খুঁজুন",
    chipsAria:"জনপ্রিয় ধরন",
    trustCod:"💵 ক্যাশ অন ডেলিভারি",
    trustCashback:"🎁 বিকাশ/নগদে ২% ক্যাশব্যাক",
    trustPhone:"📞 ০১৬০৪-১৪৯১৫০",
    resultsClear:"সব পণ্য দেখুন",
    resultsText:"“{term}” এর ফলাফল · {count}টি পণ্য",
    gridError:"পণ্য লোড করা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।",
    retry:"আবার চেষ্টা করুন",
    gridNoMatch:"এই নামে কোনো পণ্য পাওয়া যায়নি।",
    gridEmpty:"এখনো কোনো পণ্য যোগ করা হয়নি।",
    add:"যোগ করুন",
    inCart:"✓ কার্টে আছে",
    decrease:"কমান",
    increase:"বাড়ান",
    outOfStock:"স্টক শেষ",
    added:"কার্টে যোগ হয়েছে।",
    ratingAria:"{max} এর মধ্যে {avg} রেটিং, {count} টি রিভিউ",
    cartTitle:"আপনার কার্ট",
    cartClose:"কার্ট বন্ধ করুন",
    cartTotal:"মোট",
    cartOpenSheet:"অর্ডার শিট খুলুন",
    cartLoading:"পণ্য লোড হচ্ছে…",
    cartEmpty:"কার্ট এখনো খালি। পণ্য যোগ করুন।",
    cartOpenAria:"কার্ট খুলুন",
    deliveryFree:"অভিনন্দন! আপনি {saved} ডেলিভারি সাশ্রয় করেছেন। সম্পূর্ণ ফ্রি ডেলিভারি!",
    deliveryDiscount:"আপনি {saved} ডেলিভারি সাশ্রয় করছেন। আর {remain} কিনলে {maxSave} সাশ্রয়—ফ্রি ডেলিভারি!",
    deliveryBase:"আর {toDiscount} কিনলে ডেলিভারি চার্জ {base} থেকে {discounted} হবে। আর {toFree} কিনলে সম্পূর্ণ ফ্রি ডেলিভারি!",
    statusOpen0:"এখন খোলা আছে · রাত ১০টা পর্যন্ত",
    statusOpen1:"১,৫০০ টাকা বা তার বেশি কেনাকাটায় ডেলিভারি ফ্রি",
    statusOpen2:"বিকাশ/নগদে পেমেন্ট করলে ২% ক্যাশব্যাক",
    statusLate:"দোকান খোলা আছে · রাত ৯টার পর অর্ডার আগামীকাল সকাল ৮–৯টায় পৌঁছাবে",
    statusClosed:"এখন বন্ধ · সকাল ৮টায় খুলবে। অর্ডার দিয়ে রাখতে পারেন।",
    hoursTitle:"খোলা থাকে",
    hoursText:"প্রতিদিন সকাল ৮টা থেকে রাত ১০টা",
    deliveryTitle:"ডেলিভারি",
    deliveryText:"১,০০০ টাকার কম কেনাকাটায় ৫০ টাকা ডেলিভারি। ১,০০০ টাকা থেকে ১,৪৯৯ টাকা পর্যন্ত কেনাকাটায় ৩০ টাকা ডেলিভারি। ১,৫০০ টাকা বা বেশি কেনাকাটায় সম্পূর্ণ ফ্রি ডেলিভারি।",
    contactTitle:"যোগাযোগ",
    phoneLabel:"ফোন:",
    phoneValue:"০১৬০৪-১৪৯১৫০",
    waLabel:"হোয়াটসঅ্যাপ অর্ডার:",
    waValue:"০১৯৬৯-৫১৭০৯৯",
    addressLabel:"ঠিকানা:",
    addressValue:"গিদ্দা নারায়ণপুর, পুরাতন সমাজ কল্যাণ",
    footer:"© মনোহারি বাজার। পণ্যের দাম ও প্রাপ্যতা অর্ডারের আগে দোকানে নিশ্চিত করুন।",
    sheetTitle:"অর্ডার শিট",
    openOrderNotice:"আপনার অর্ডার {code} এখনো অপেক্ষমাণ (বর্তমান মোট {total})। এখন যে পণ্যগুলো কার্টে আছে সেগুলো ওই অর্ডারেই যোগ হবে। নাম, ফোন ও ঠিকানা আগের অর্ডারের মতোই থাকবে; কিছু বদলাতে চাইলে বিশেষ নির্দেশনায় লিখুন।",
    openOrderEstimate:"যোগ হওয়ার পর আনুমানিক মোট: {amount}",
    sheetCloseAria:"অর্ডার শিট বন্ধ করুন",
    authNote:"এখনই কিছু কিনতে হবে না—স্বাধীনভাবে সব পণ্য দেখুন ও কার্টে রাখুন। অর্ডার নিশ্চিত করার সময়েই কেবল Google দিয়ে সাইন ইন করতে হবে।",
    authGoogle:"Google দিয়ে সাইন ইন",
    authRedirecting:"Google-এ নিয়ে যাওয়া হচ্ছে...",
    authSignOut:"সাইন আউট",
    customerFallback:"গ্রাহক",
    accountTitle:"আমার অ্যাকাউন্ট",
    accountOpenAria:"আমার অ্যাকাউন্ট খুলুন",
    accountCloseAria:"অ্যাকাউন্ট বন্ধ করুন",
    accountGuestNote:"অর্ডার ও রিভিউ সংরক্ষণ করতে Google দিয়ে সাইন ইন করুন।",
    accountOrdersTitle:"আমার অর্ডার",
    accountOrdersLoading:"আপনার অর্ডার লোড হচ্ছে…",
    accountOrdersEmpty:"এখনো কোনো অর্ডার নেই।",
    accountOrdersError:"অর্ডারগুলো লোড করা যায়নি।",
    accountOrderUpdated:"{count} বার আপডেট হয়েছে",
    accountOrderStatusPending:"অপেক্ষমাণ",
    accountOrderStatusConfirmed:"নিশ্চিত",
    accountOrderStatusDelivered:"ডেলিভারি হয়েছে",
    accountOrderStatusCancelled:"বাতিল",
    fieldName:"আপনার নাম",
    fieldPhone:"মোবাইল নম্বর",
    fieldPhonePlaceholder:"০১৭XXXXXXXX",
    fieldAddress:"ডেলিভারির সম্পূর্ণ ঠিকানা",
    fieldAddressPlaceholder:"এলাকা, ইউনিয়ন/ওয়ার্ড, গ্রাম বা বাসার ঠিকানা",
    paymentTitle:"পেমেন্ট",
    payCod:"ক্যাশ অন ডেলিভারি",
    payBkash:"বিকাশ",
    payNagad:"নগদ",
    paySoon:"শীঘ্রই আসছে",
    payNote:"বিকাশ/নগদে পেমেন্টে প্রতি {per} টাকায় {cashback} টাকা ক্যাশব্যাক। অর্ডার নিশ্চিত করার আগে অগ্রিম পেমেন্ট করতে হবে। অর্ডার নিশ্চিতের পরে পেমেন্ট করলে ক্যাশব্যাক নেই।",
    trxLabel:"বিকাশ/নগদের ট্রানজেকশন আইডি",
    trxPlaceholder:"TrxID লিখুন",
    paidBefore:"আমি অর্ডার নিশ্চিত করার আগেই পেমেন্ট সম্পন্ন করেছি",
    noteLabel:"বিশেষ নির্দেশনা (ঐচ্ছিক)",
    orderConfirm:"অর্ডার নিশ্চিত করুন",
    orderSubmitting:"অর্ডার পাঠানো হচ্ছে...",
    orderDoneTitle:"অর্ডার নিশ্চিত",
    orderDoneHeading:"অর্ডার নিশ্চিত হয়েছে!",
    orderAddedHeading:"অর্ডারে পণ্য যোগ হয়েছে!",
    orderAddedText:"নতুন পণ্যগুলো আগের অর্ডারেই যোগ করা হয়েছে। পুরো অর্ডারটি একসাথে একটি অর্ডার হিসেবে প্রক্রিয়া করা হবে।",
    orderAddedKicker:"অর্ডার আপডেট",
    orderAddedUpdateLabel:"আপডেট নম্বর",
    orderAddedItemsLabel:"যোগ করা পণ্য",
    orderDoneText:"ধন্যবাদ! আমরা আপনার অর্ডার পেয়েছি। আমাদের প্রতিনিধি শীঘ্রই ফোনে যোগাযোগ করে অর্ডারটি নিশ্চিত করবেন।",
    orderDoneKeep:"এই অর্ডার নম্বরটি সংরক্ষণ করে রাখুন। যোগাযোগের সময় এটি বললে দ্রুত সহায়তা পাবেন।",
    orderDoneClose:"কেনাকাটা চালিয়ে যান",
    sumSubtotal:"পণ্যের মোট",
    sumDelivery:"ডেলিভারি চার্জ",
    sumFree:"বিনামূল্যে",
    sumSaving:"ডেলিভারি সাশ্রয়",
    sumTotal:"সর্বমোট",
    sumEmpty:"কার্ট খালি। আগে পণ্য যোগ করুন।",
    doneOrderNo:"অর্ডার নম্বর",
    donePhone:"মোবাইল নম্বর",
    doneTotal:"মোট পরিশোধযোগ্য",
    errProductsLoading:"পণ্য লোড হচ্ছে, একটু অপেক্ষা করুন।",
    errCartEmpty:"আগে কার্টে পণ্য যোগ করুন।",
    errSignInRequired:"অর্ডার নিশ্চিত করতে আগে Google দিয়ে সাইন ইন করুন।",
    errFieldsRequired:"নাম, মোবাইল নম্বর ও ঠিকানা দিন।",
    errPhoneInvalid:"সঠিক মোবাইল নম্বর দিন, যেমন ০১৭XXXXXXXX।",
    errWalletPayment:"ক্যাশব্যাক পেতে অর্ডার নিশ্চিত করার আগে পেমেন্ট করুন, TrxID দিন এবং নিশ্চিতকরণ বক্সে টিক দিন।",
    afterHoursTitle:"ডেলিভারির সময়",
    afterHoursLate:"আমাদের অনলাইন শপ রাত ৯টার পর বন্ধ হয়ে যায়। তাই আপনার অর্ডারটি আমরা আগামীকাল সকাল ৮টা থেকে ৯টার মধ্যে পৌঁছে দেব, ইনশাআল্লাহ। এই ডেলিভারি সময়ে আপনার সম্মতি থাকলে OK চাপ দিয়ে অর্ডার কনফার্ম করুন।",
    afterHoursEarly:"আমাদের দোকান এখন বন্ধ। আপনার অর্ডারটি আজ সকাল ৮টা থেকে ৯টার মধ্যে পৌঁছে দেওয়া হবে, ইনশাআল্লাহ। এই ডেলিভারি সময়ে সম্মতি থাকলে OK চাপুন।",
    afterHoursYes:"ঠিক আছে, অর্ডার করুন",
    afterHoursNo:"এখন না",
    errAfterHoursDeclined:"আপনি ডেলিভারির সময়ে সম্মতি দেননি। অর্ডারটি পাঠানো হয়নি।",
    errNoServer:"অর্ডার সার্ভারে পাঠানো যাচ্ছে না। একটু পরে আবার চেষ্টা করুন অথবা দোকানে ফোন করুন।",
    errOrderFailed:"অর্ডার পাঠানো যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।",
    errBlocked:"এই অ্যাকাউন্ট থেকে এখন অনলাইন অর্ডার নেওয়া যাচ্ছে না। অনুগ্রহ করে ফোনে যোগাযোগ করুন।",
    errTooManyUpdates:"এই অর্ডারে আর পণ্য যোগ করা যাচ্ছে না। অনুগ্রহ করে ফোনে যোগাযোগ করুন।",
    errRateLimit:"আজ অনেকগুলো অর্ডার দেওয়া হয়েছে। একটু পরে চেষ্টা করুন বা ফোনে যোগাযোগ করুন।",
    errOutOfStock:"{name} এখন স্টকে নেই। কার্ট থেকে সরিয়ে আবার চেষ্টা করুন।",
    errProductGone:"একটি পণ্য আর পাওয়া যাচ্ছে না। কার্ট আপডেট করা হয়েছে, আবার দেখে নিন।",
    errBadQty:"পরিমাণ সঠিক নয় বা সীমার বেশি। কার্টে পরিমাণ ঠিক করে আবার চেষ্টা করুন।",
    errBadInput:"তথ্য সঠিক নয়। ফর্ম ও কার্ট দেখে আবার চেষ্টা করুন।",
    genericProductName:"একটি পণ্য",
    authOk:"সাইন ইন সম্পন্ন। এবার অর্ডার নিশ্চিত করুন।",
    authFail:"সাইন ইন সম্পন্ন হয়নি। আবার চেষ্টা করুন।",
    errGoogleUnavailable:"Google সাইন ইন এখন পাওয়া যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।",
    errGoogleStart:"Google সাইন ইন শুরু করা যায়নি। আবার চেষ্টা করুন।",
    msgSignedOut:"সাইন আউট হয়েছে। অর্ডার করতে আবার Google দিয়ে সাইন ইন করুন।",
    announceOrderDone:"অর্ডার নিশ্চিত হয়েছে। অর্ডার নম্বর {code}",
    announceOrderAdded:"অর্ডারে পণ্য যোগ হয়েছে। আপডেট নম্বর {n}। অর্ডার নম্বর {code}",
    back:"‹ পেছনে",
    backAria:"পেছনে যান",
    inStock:"স্টকে আছে",
    buyNow:"এখনই কিনুন",
    callOrder:"📞 ফোনে অর্ডার",
    waAsk:"💬 হোয়াটসঅ্যাপে জিজ্ঞাসা করুন",
    waAskText:"আসসালামু আলাইকুম, আমি {name} পণ্যটি সম্পর্কে জানতে চাই।",
    galleryPrev:"আগের ছবি",
    galleryNext:"পরের ছবি",
    galleryViewAria:"ছবি {n} দেখুন",
    galleryAlt:"{name} — ছবি {n}",
    detailsHeading:"পণ্যের বিবরণ",
    infoCategory:"ধরন",
    infoUnit:"একক",
    infoMinQty:"সর্বনিম্ন পরিমাণ",
    infoDelivery:"ডেলিভারি",
    infoPayment:"পেমেন্ট",
    infoPaymentValue:"ক্যাশ অন ডেলিভারি, বিকাশ, নগদ",
    deliveryInfo:"{discountMin} টাকার কমে {base}; {discountMin}–{discountMax} টাকায় {discounted}; {freeMin} টাকা বা বেশি হলে ফ্রি ডেলিভারি।",
    relatedTitle:"সম্পর্কিত পণ্য",
    relatedPrev:"আগের পণ্য",
    relatedNext:"পরের পণ্য",
    reviewsTitle:"রিভিউ ও রেটিং",
    reviewsLoading:"রিভিউ লোড হচ্ছে…",
    reviewVerified:"যাচাইকৃত ক্রেতা",
    starAria:"{max} এর মধ্যে {n}",
    reviewCount:"({count} টি রিভিউ)",
    reviewCountOne:"({count} টি রিভিউ)",
    reviewStatusPending:"অনুমোদনের অপেক্ষায়",
    reviewStatusApproved:"প্রকাশিত",
    reviewStatusRejected:"প্রকাশ করা হয়নি",
    yourReview:"আপনার রিভিউ",
    writeReview:"আপনার রিভিউ লিখুন",
    updateReview:"আপডেট করুন",
    submitReview:"রিভিউ জমা দিন",
    updateReviewHint:"আপডেট করলে রিভিউ আবার যাচাইয়ের জন্য যাবে।",
    deleteReview:"রিভিউ মুছুন",
    reviewGuestNote:"রিভিউ জমা দিতে Google সাইন ইন লাগবে।",
    ratingPickerAria:"স্টার রেটিং",
    reviewCommentLabel:"আপনার মতামত (ঐচ্ছিক)",
    reviewCommentPlaceholder:"পণ্যটি সম্পর্কে আপনার মতামত লিখুন (ঐচ্ছিক)",
    reviewMore:"আরও দেখুন",
    reviewLoadingMore:"লোড হচ্ছে…",
    reviewSubmitSaving:"পাঠানো হচ্ছে…",
    reviewDeleteConfirm:"নিশ্চিত? মুছুন",
    reviewDeleting:"মুছছে…",
    reviewEmpty:"এখনো কোনো রিভিউ নেই। প্রথম রিভিউটি আপনিই দিন!",
    reviewsLoadError:"রিভিউ লোড করা যায়নি।",
    errReviewRating:"আগে স্টার রেটিং বেছে নিন।",
    errReviewSignIn:"রিভিউ জমা দিতে Google দিয়ে সাইন ইন করুন।",
    errReviewSave:"রিভিউ সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।",
    errReviewDelete:"রিভিউ মোছা যায়নি। আবার চেষ্টা করুন।",
    errReviewDeleteSignIn:"রিভিউ মুছতে Google দিয়ে সাইন ইন করুন।",
    reviewThanks:"ধন্যবাদ! আপনার রিভিউ যাচাইয়ের পর প্রকাশিত হবে।",
    reviewDeleted:"আপনার রিভিউ মুছে ফেলা হয়েছে।"
  },
  en:{
    brand:"Monohari Bazar",
    whatsapp:"WhatsApp",
    waAria:"Message us on WhatsApp",
    cart:"Cart",
    more:"More",
    allProducts:"All products",
    menuContact:"Contact & delivery",
    menuOrderSheet:"Order sheet",
    heroTitle:"Everything you need, in one place",
    heroSubtitle:"Rice, lentils, oil, soap — search, add to cart, and order from home.",
    searchPlaceholder:"What are you looking for? e.g. rice, soap, notebook",
    searchAria:"Search products",
    searchButton:"Search",
    chipsAria:"Popular categories",
    trustCod:"💵 Cash on Delivery",
    trustCashback:"🎁 2% cashback on bKash/Nagad",
    trustPhone:"📞 01604-149150",
    resultsClear:"Show all products",
    resultsText:"Results for “{term}” · {count} products",
    gridError:"Could not load products. Check your internet connection and try again.",
    retry:"Try again",
    gridNoMatch:"No products found for this search.",
    gridEmpty:"No products have been added yet.",
    add:"Add",
    inCart:"✓ In cart",
    decrease:"Decrease",
    increase:"Increase",
    outOfStock:"Out of stock",
    added:"added to cart.",
    ratingAria:"{avg} out of {max}, {count} reviews",
    cartTitle:"Your cart",
    cartClose:"Close cart",
    cartTotal:"Total",
    cartOpenSheet:"Open order sheet",
    cartLoading:"Loading products…",
    cartEmpty:"Your cart is empty. Add some products.",
    cartOpenAria:"Open cart",
    deliveryFree:"Congrats! You saved {saved} on delivery. Free delivery unlocked!",
    deliveryDiscount:"You're saving {saved} on delivery. Spend {remain} more to save {maxSave} and get free delivery!",
    deliveryBase:"Spend {toDiscount} more and the delivery charge drops from {base} to {discounted}. Spend {toFree} more for free delivery!",
    statusOpen0:"Open now · until 10 PM",
    statusOpen1:"Free delivery on orders of ৳1,500 or more",
    statusOpen2:"2% cashback on bKash/Nagad payments",
    statusLate:"Open now · orders after 9 PM will arrive tomorrow between 8 AM and 9 AM",
    statusClosed:"Closed now · opens at 8 AM. You can still place an order.",
    hoursTitle:"Opening hours",
    hoursText:"Every day, 8 AM to 10 PM",
    deliveryTitle:"Delivery",
    deliveryText:"Orders under ৳1,000: ৳50 delivery. Orders from ৳1,000 to ৳1,499: ৳30 delivery. Orders of ৳1,500 or more: free delivery.",
    contactTitle:"Contact",
    phoneLabel:"Phone:",
    phoneValue:"01604-149150",
    waLabel:"WhatsApp orders:",
    waValue:"01969-517099",
    addressLabel:"Address:",
    addressValue:"Gidda Narayanpur, Puraton Samaj Kalyan",
    footer:"© Monohari Bazar. Please confirm prices and availability with the shop before ordering.",
    sheetTitle:"Order sheet",
    openOrderNotice:"Your order {code} is still pending (current total {total}). Items now in your cart will be added to that same order. The name, phone and address will stay the same as the previous order; write them in Special instructions if you want to change anything.",
    openOrderEstimate:"Estimated total after adding: {amount}",
    sheetCloseAria:"Close order sheet",
    authNote:"You do not need to buy anything now—browse all products freely and add them to your cart. You only need to sign in with Google when you confirm the order.",
    authGoogle:"Sign in with Google",
    authRedirecting:"Redirecting to Google...",
    authSignOut:"Sign out",
    customerFallback:"Customer",
    accountTitle:"My account",
    accountOpenAria:"Open my account",
    accountCloseAria:"Close account",
    accountGuestNote:"Sign in with Google to save your orders and reviews.",
    accountOrdersTitle:"My orders",
    accountOrdersLoading:"Loading your orders…",
    accountOrdersEmpty:"No orders yet.",
    accountOrdersError:"Could not load your orders.",
    accountOrderUpdated:"Updated {count} time(s)",
    accountOrderStatusPending:"Pending",
    accountOrderStatusConfirmed:"Confirmed",
    accountOrderStatusDelivered:"Delivered",
    accountOrderStatusCancelled:"Cancelled",
    fieldName:"Your name",
    fieldPhone:"Mobile number",
    fieldPhonePlaceholder:"017XXXXXXXX",
    fieldAddress:"Full delivery address",
    fieldAddressPlaceholder:"Area, union/ward, village or house address",
    paymentTitle:"Payment",
    payCod:"Cash on Delivery",
    payBkash:"bKash",
    payNagad:"Nagad",
    paySoon:"Coming soon",
    payNote:"Pay with bKash/Nagad and get ৳{cashback} cashback on every ৳{per}. Pay in advance before confirming the order. There is no cashback if you pay after confirming the order.",
    trxLabel:"bKash/Nagad transaction ID",
    trxPlaceholder:"Enter TrxID",
    paidBefore:"I have completed the payment before confirming the order",
    noteLabel:"Special instructions (optional)",
    orderConfirm:"Confirm order",
    orderSubmitting:"Placing order...",
    orderDoneTitle:"Order confirmed",
    orderDoneHeading:"Order confirmed!",
    orderAddedHeading:"Items added to your order!",
    orderAddedText:"The new items have been added to your existing order. The entire order will be processed together as one order.",
    orderAddedKicker:"Order Updated",
    orderAddedUpdateLabel:"Update number",
    orderAddedItemsLabel:"Added items",
    orderDoneText:"Thank you! We have received your order. Our representative will call you shortly to confirm it.",
    orderDoneKeep:"Keep this order number. Mention it when we contact you for faster help.",
    orderDoneClose:"Continue shopping",
    sumSubtotal:"Item subtotal",
    sumDelivery:"Delivery charge",
    sumFree:"Free",
    sumSaving:"Delivery saving",
    sumTotal:"Grand total",
    sumEmpty:"Your cart is empty. Add products first.",
    doneOrderNo:"Order number",
    donePhone:"Mobile number",
    doneTotal:"Total payable",
    errProductsLoading:"Products are loading, please wait a moment.",
    errCartEmpty:"Add products to the cart first.",
    errSignInRequired:"Sign in with Google before confirming the order.",
    errFieldsRequired:"Enter your name, mobile number and address.",
    errPhoneInvalid:"Enter a valid mobile number, e.g. 017XXXXXXXX.",
    errWalletPayment:"To get cashback, pay before confirming the order, enter the TrxID and tick the confirmation box.",
    afterHoursTitle:"Delivery time",
    afterHoursLate:"Our online shop closes after 9 PM. Your order will be delivered tomorrow between 8 AM and 9 AM, InshaAllah. If you agree to this delivery time, press OK to confirm the order.",
    afterHoursEarly:"Our shop is closed now. Your order will be delivered today between 8 AM and 9 AM, InshaAllah. If you agree to this delivery time, press OK.",
    afterHoursYes:"OK, place order",
    afterHoursNo:"Not now",
    errAfterHoursDeclined:"You did not agree to the delivery time. The order was not sent.",
    errNoServer:"The order cannot be sent to the server. Try again later or call the shop.",
    errOrderFailed:"The order could not be sent. Check your internet connection and try again.",
    errBlocked:"Online ordering is currently unavailable for this account. Please contact us by phone.",
    errTooManyUpdates:"No more items can be added to this order. Please contact us by phone.",
    errRateLimit:"Too many orders have been placed today. Please try again later or contact us by phone.",
    errOutOfStock:"{name} is out of stock now. Remove it from the cart and try again.",
    errProductGone:"A product is no longer available. The cart has been updated; please review it and try again.",
    errBadQty:"The quantity is invalid or above the limit. Fix the quantity in the cart and try again.",
    errBadInput:"The information is invalid. Check the form and cart and try again.",
    genericProductName:"A product",
    authOk:"Sign-in complete. You can now confirm your order.",
    authFail:"Sign-in did not complete. Please try again.",
    errGoogleUnavailable:"Google sign-in is not available right now. Please try again later.",
    errGoogleStart:"Could not start Google sign-in. Please try again.",
    msgSignedOut:"You are signed out. Sign in with Google again to place an order.",
    announceOrderDone:"Order confirmed. Order number {code}",
    announceOrderAdded:"Items added to your order. Update number {n}. Order number {code}",
    back:"‹ Back",
    backAria:"Go back",
    inStock:"In stock",
    buyNow:"Buy now",
    callOrder:"📞 Order by phone",
    waAsk:"💬 Ask on WhatsApp",
    waAskText:"Assalamu Alaikum, I want to know about the product {name}.",
    galleryPrev:"Previous image",
    galleryNext:"Next image",
    galleryViewAria:"View image {n}",
    galleryAlt:"{name} — image {n}",
    detailsHeading:"Product details",
    infoCategory:"Category",
    infoUnit:"Unit",
    infoMinQty:"Minimum quantity",
    infoDelivery:"Delivery",
    infoPayment:"Payment",
    infoPaymentValue:"Cash on Delivery, bKash, Nagad",
    deliveryInfo:"Under ৳{discountMin}: {base}; ৳{discountMin}–৳{discountMax}: {discounted}; ৳{freeMin} or more: free delivery.",
    relatedTitle:"Related products",
    relatedPrev:"Previous products",
    relatedNext:"Next products",
    reviewsTitle:"Reviews & ratings",
    reviewsLoading:"Loading reviews…",
    reviewVerified:"Verified buyer",
    starAria:"{n} out of {max}",
    reviewCount:"({count} reviews)",
    reviewCountOne:"({count} review)",
    reviewStatusPending:"Pending approval",
    reviewStatusApproved:"Published",
    reviewStatusRejected:"Not published",
    yourReview:"Your review",
    writeReview:"Write your review",
    updateReview:"Update review",
    submitReview:"Submit review",
    updateReviewHint:"If you update, your review will go for verification again.",
    deleteReview:"Delete review",
    reviewGuestNote:"You need to sign in with Google to submit a review.",
    ratingPickerAria:"Star rating",
    reviewCommentLabel:"Your opinion (optional)",
    reviewCommentPlaceholder:"Write your opinion about the product (optional)",
    reviewMore:"Load more",
    reviewLoadingMore:"Loading…",
    reviewSubmitSaving:"Submitting…",
    reviewDeleteConfirm:"Confirm? Delete",
    reviewDeleting:"Deleting…",
    reviewEmpty:"No reviews yet. Be the first to review!",
    reviewsLoadError:"Could not load reviews.",
    errReviewRating:"Choose a star rating first.",
    errReviewSignIn:"Sign in with Google to submit a review.",
    errReviewSave:"Could not save the review. Please try again.",
    errReviewDelete:"Could not delete the review. Please try again.",
    errReviewDeleteSignIn:"Sign in with Google to delete your review.",
    reviewThanks:"Thank you! Your review will be published after verification.",
    reviewDeleted:"Your review has been deleted."
  }
};
/* Customer-facing display helpers. bn(n) keeps the old name but returns plain digits in English. */
const bn=n=>lang==="en"?String(n):bnDigits(n);
const UNIT_EN={পিস:"pc",কেজি:"kg",লিটার:"L",প্যাকেট:"pack",ডজন:"dozen",বোতল:"bottle",বস্তা:"sack",হালি:"hali (4 pcs)",কেস:"case"};
function tForLang(forLang,key,vars){
  const table=I18N[forLang]||I18N.bn;
  let text=Object.prototype.hasOwnProperty.call(table,key)?table[key]:I18N.bn[key];
  if(text===undefined||text===null)text=key;
  text=String(text);
  if(vars&&typeof vars==="object"){
    text=text.replace(/\{([a-zA-Z0-9_]+)\}/g,(match,name)=>Object.prototype.hasOwnProperty.call(vars,name)?String(vars[name]):match);
  }
  return text;
}
function t(key,vars){
  return tForLang(lang,key,vars);
}
function unitLabelFor(unit,forLang){
  if(forLang==="en")return UNIT_EN[unit]||unit;
  return unit;
}
function unitLabel(unit){
  return unitLabelFor(unit,lang);
}
function money(n){
  return lang==="en"?"৳"+bn(n):bn(n)+" টাকা";
}
function dateLocaleFor(forLang){
  return forLang==="en"?"en-GB":"bn-BD";
}
function dateLocale(){
  return dateLocaleFor(lang);
}
function pName(product){
  if(!product)return "";
  if(lang==="en"&&typeof product.ne==="string"&&product.ne.trim())return product.ne;
  return product.n||"";
}
function pDesc(product){
  if(!product)return "";
  if(lang==="en"&&typeof product.de==="string"&&product.de.trim())return product.de;
  return product.d||"";
}
function pCat(product){
  if(!product)return "";
  if(lang==="en"){
    if(typeof product.ce==="string"&&product.ce.trim())return product.ce;
    if(categoryEnMap[product.c])return categoryEnMap[product.c];
  }
  return product.c||"";
}
function pDetails(product){
  if(!product)return "";
  if(lang==="en"&&typeof product.dte==="string"&&product.dte.trim())return product.dte;
  return product.dt||"";
}
/* Map each Bengali category to the most frequent non-empty English category among its products (first wins ties). */
function rebuildCategoryEnMap(){
  const byCategory=new Map();
  P.forEach(x=>{
    const ce=typeof x.ce==="string"?x.ce.trim():"";
    if(!ce||!x.c)return;
    if(!byCategory.has(x.c))byCategory.set(x.c,new Map());
    const counts=byCategory.get(x.c);
    counts.set(ce,(counts.get(ce)||0)+1);
  });
  const next={};
  byCategory.forEach((counts,cat)=>{
    let best="",bestCount=0;
    counts.forEach((count,value)=>{
      if(count>bestCount){
        best=value;
        bestCount=count;
      }
    });
    if(best)next[cat]=best;
  });
  categoryEnMap=next;
}
/* Numbers that appear inside translated static text (for example the payment note) */
function commaNumber(n){
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,",");
}
/* Refresh data-i18n-vars attributes whose values come from JS constants and active-language digits */
function syncStaticVarAttrs(){
  const payNote=$("payNote");
  if(!payNote)return;
  payNote.setAttribute("data-i18n-vars",JSON.stringify({
    per:bn(commaNumber(DISCOUNT_AT)),
    cashback:bn(Math.round(DISCOUNT_AT*0.02))
  }));
}
function applyStaticTranslations(){
  syncStaticVarAttrs();
  document.querySelectorAll("[data-i18n]").forEach(el=>{
    let vars=null;
    const raw=el.getAttribute("data-i18n-vars");
    if(raw){
      try{vars=JSON.parse(raw);}catch(e){vars=null;}
    }
    el.textContent=t(el.getAttribute("data-i18n"),vars);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>{
    el.setAttribute("placeholder",t(el.getAttribute("data-i18n-placeholder")));
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach(el=>{
    el.setAttribute("aria-label",t(el.getAttribute("data-i18n-aria-label")));
  });
  document.querySelectorAll("[data-i18n-title]").forEach(el=>{
    el.setAttribute("title",t(el.getAttribute("data-i18n-title")));
  });
}
function updateLangSwitch(){
  document.querySelectorAll(".langsw button[data-lang]").forEach(btn=>{
    btn.setAttribute("aria-pressed",String(btn.getAttribute("data-lang")===lang));
  });
}
const HOME_TITLE_BN=document.title;
const HOME_TITLE_EN="Monohari Bazar | Everyday essentials";
function homeDocumentTitle(){
  return lang==="en"?HOME_TITLE_EN:HOME_TITLE_BN;
}
function productDocumentTitle(product){
  if(!product)return homeDocumentTitle();
  return lang==="en"?pName(product)+" | Monohari Bazar":product.n+" | মনোহারি বাজার";
}
function rerenderOpenProduct(){
  if(viewingProductId==null)return;
  const product=P.find(p=>p.id===viewingProductId);
  const view=$("productView");
  if(!product||!view||view.hidden)return;
  const galleryIndex=currentSlideIndex();
  const scrollX=window.scrollX;
  const scrollY=window.scrollY;
  const oldForm=$("rvForm");
  const reviewState=oldForm?{
    productId:viewingProductId,
    rating:reviewPickerValue(),
    comment:$("rvComment")?$("rvComment").value:""
  }:null;
  stopRelatedCarousel();
  view.innerHTML=productViewHTML(product);
  bindGalleryScroll();
  restoreGalleryPosition(galleryIndex);
  const relatedWrap=view.querySelector(".rel-wrap");
  if(relatedWrap)initRelatedCarousel(relatedWrap);
  document.title=productDocumentTitle(product);
  if(typeof loadReviews==="function"){
    const restore=()=>restoreReviewFormState(reviewState);
    const pending=loadReviews(product.id);
    if(pending&&typeof pending.then==="function")pending.then(restore,restore);
    restore();
  }
  window.scrollTo(scrollX,scrollY);
}
function setLang(next){
  if(next!=="bn"&&next!=="en")return;
  lang=next;
  writeStore(LANG_KEY,lang);
  if(document.documentElement)document.documentElement.lang=lang;
  homeTitle=homeDocumentTitle();
  document.title=homeTitle;
  updateLangSwitch();
  applyStaticTranslations();
  renderStatusBar();
  renderHeroChips();
  grid();
  render();
  updateResultsBar();
  updateDeliveryProgress();
  updateCustomerAuthBox();
  updateAccountUI();
  renderCheckoutMessage();
  if($("sheet")&&$("sheet").classList.contains("on")){
    if(lastOrderDone&&$("orderDone")&&!$("orderDone").hidden){
      renderOrderDoneView(lastOrderDone);
    }else{
      sum();
    }
    updateSheetTitle();
  }
  rerenderOpenProduct();
}
if(lang==="en"){
  if(document.documentElement)document.documentElement.lang="en";
  document.title=HOME_TITLE_EN;
  applyStaticTranslations();
}
updateLangSwitch();
document.addEventListener("click",event=>{
  const button=event.target&&event.target.closest?event.target.closest(".langsw button[data-lang]"):null;
  if(!button)return;
  setLang(button.getAttribute("data-lang"));
});

/* Data constants used by admin and existing quantity rules; never translated. */
const STR={
  step:"ধাপ",
  kg:"কেজি",
  liter:"লিটার"
};

/* ===== QUANTITY HELPERS ===== */
/* ধাপ ও প্রথমবারের পরিমাণ ডেটাবেসে কেজি/লিটার/সাধারণ সংখ্যা হিসেবেই থাকে;
   অ্যাডমিন ফর্মে কেজি→গ্রাম, লিটার→মিলি হিসেবে দেখানো ও নেওয়া হয়। */
const MIN_STEP=0.05,MAX_STEP=999;
const MAX_QTY=99;
function isMeasureUnit(unit){
  return unit===STR.kg||unit===STR.liter;
}
/* সংরক্ষিত মান যাচাই: সর্বোচ্চ দুই দশমিক, ০.০৫ থেকে ৯৯৯ */
function parseStepValue(value){
  const step=Number(value);
  if(!Number.isFinite(step)||step<MIN_STEP||step>MAX_STEP)return null;
  if(Math.abs(step*100-Math.round(step*100))>1e-9)return null;
  return roundQty(step);
}
function normalizeStep(value){
  const step=parseStepValue(Number(value));
  return step===null?1:step;
}
/* অ্যাডমিনের লেখা (গ্রাম/মিলি/সংখ্যা) → সংরক্ষিত মান (কেজি/লিটার/সংখ্যা) */
function inputToQty(text,unit){
  const raw=en(text==null?"":String(text).trim());
  if(!raw)return null;
  const value=Number(raw);
  if(!Number.isFinite(value)||value<=0)return null;
  return isMeasureUnit(unit)?value/1000:value;
}
function qtyToInput(qty,unit){
  return isMeasureUnit(unit)?String(Math.round(qty*1000)):String(qty);
}
function maxQtyFor(product){
  const step=normalizeStep(product.s);
  return Math.max(step,roundQty(Math.floor(MAX_QTY/step+1e-9)*step));
}
/* প্রথমবার যোগের পরিমাণ: অ্যাডমিন দিলে সেটি, নাহলে পুরোনো নিয়ম (ধাপ বা ১) */
function firstQtyFor(product){
  const step=normalizeStep(product.s);
  const max=maxQtyFor(product);
  if(product.fq>0){
    const ratio=product.fq/step;
    if(Math.abs(ratio-Math.round(ratio))<1e-9){
      return Math.min(roundQty(product.fq),max);
    }
  }
  return Math.min(roundQty(Math.ceil(roundQty(1/step))*step),max);
}
function roundQty(qty){
  return Math.round(qty*100)/100;
}
function lineTotal(product,qty){
  return Math.round(product.p*qty);
}
function formatQtyForLang(qty,unit,forLang){
  const value=Number(qty)||0;
  const digits=n=>forLang==="en"?String(n):bnDigits(n);
  if(unit===STR.kg||unit===STR.liter){
    const isWeight=unit===STR.kg;
    const smallUnit=isWeight?(forLang==="en"?"g":"গ্রাম"):(forLang==="en"?"ml":"মিলি");
    const wholeUnit=isWeight?(forLang==="en"?"kg":STR.kg):(forLang==="en"?"L":STR.liter);
    const small=Math.round(value*1000);
    const whole=Math.floor(small/1000);
    const rest=small%1000;
    if(whole===0)return digits(rest)+" "+smallUnit;
    if(rest===0)return digits(whole)+" "+wholeUnit;
    return digits(whole)+" "+wholeUnit+" "+digits(rest)+" "+smallUnit;
  }
  const unitText=unitLabelFor(unit,forLang);
  return unit?digits(value)+" "+unitText:digits(value);
}
function formatQty(qty,unit){
  return formatQtyForLang(qty,unit,lang);
}
/* Admin lists, CSV and order payload formatting stay in the original Bengali format. */
function formatQtyBn(qty,unit){
  return formatQtyForLang(qty,unit,"bn");
}

const cats=()=>[...new Set(P.map(x=>x.c))];
const KS=["#0e5a5f","#a0522d","#8a3b6e","#2e6f9e","#7a1f3d","#3d8f5a","#c58a1c","#5d6f8a"];
/* ===== BROWSER STORAGE ===== */
/* ব্রাউজারের private mode বা blocked storage-এও সাইট চলবে—সব কাজ try/catch-এর ভিতরে,
   কখনো throw করবে না। */
const CART_KEY="mb_cart_v1";
const RESUME_KEY="mb_resume_v1";
const RESUME_MAX_AGE=15*60*1000;
function readStore(key){
  try{
    const raw=window.localStorage.getItem(key);
    if(!raw)return null;
    return JSON.parse(raw);
  }catch(e){
    return null;
  }
}
function writeStore(key,value){
  try{
    window.localStorage.setItem(key,JSON.stringify(value));
  }catch(e){}
}
function clearStore(key){
  try{
    window.localStorage.removeItem(key);
  }catch(e){}
}
/* সংরক্ষিত কার্ট যাচাই: শুধু সংখ্যা আইডি, মান ০-এর বেশি ও MAX_QTY-এর মধ্যে, সর্বোচ্চ ১০০টি */
function loadCart(){
  const saved=readStore(CART_KEY);
  const out={};
  if(!saved||typeof saved!=="object")return out;
  for(const key of Object.keys(saved).slice(0,100)){
    if(!/^\d+$/.test(key))continue;
    const value=Number(saved[key]);
    if(!Number.isFinite(value))continue;
    if(value<=0||value>MAX_QTY)continue;
    out[key]=value;
  }
  return out;
}
function saveCart(){
  writeStore(CART_KEY,cart);
}

let q="",cart=loadCart();
let resumePending=!!readStore(RESUME_KEY);

/* একই ফিল্টার নিয়ম গ্রিড ও ফলাফল বার—দুই জায়গায় ব্যবহার হয় */
let gridRanks=new Map(),gridRankNext=0;
function ensureGridRanks(list){
  const fresh=list.filter(x=>!gridRanks.has(String(x.id)));
  if(!fresh.length)return;
  for(let i=fresh.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    const t=fresh[i];fresh[i]=fresh[j];fresh[j]=t;
  }
  fresh.forEach(x=>gridRanks.set(String(x.id),gridRankNext++));
}
function visibleProducts(){
  ensureGridRanks(P);
  const needle=q.trim().toLowerCase();
  const list=needle?P.filter(x=>{
    const haystack=[x.n,x.d,x.c,x.ne,x.de,x.ce,categoryEnMap[x.c]].map(value=>value==null?"":String(value)).join(" ").toLowerCase();
    return haystack.includes(needle);
  }):P.slice();
  return list.sort((a,b)=>{
    const stock=(a.o?1:0)-(b.o?1:0);
    if(stock)return stock;
    return (gridRanks.get(String(a.id))??0)-(gridRanks.get(String(b.id))??0);
  });
}
function grid(){
  if(productsState==="loading"){
    $("grid").innerHTML=Array.from({length:8},()=>'<article class="item skeleton" aria-hidden="true"><div class="sk-img"></div><div class="body"><div class="sk-line w70"></div><div class="sk-line w40"></div><div class="sk-btn"></div></div></article>').join("");
    return;
  }
  if(productsState==="error"){
    $("grid").innerHTML=`<div class="empty"><p>${esc(t("gridError"))}</p><button type="button" id="retryProducts" class="ib">${esc(t("retry"))}</button></div>`;
    return;
  }
  const L=visibleProducts();
  if(!L.length){
    $("grid").innerHTML=`<p class="empty">${esc(t(q.trim()?"gridNoMatch":"gridEmpty"))}</p>`;
    return;
  }
  const reveal=!gridRevealDone;
  gridRevealDone=true;
  $("grid").innerHTML=L.map(p=>productCardHTML(p,reveal?"reveal-in":"")).join("");
}
/* Approved review stars, average, and count for one card; empty without reviews. */
function ratingHTML(product){
  const stats=product?ratingStats[Number(product.id)]:null;
  if(!stats||stats.count<=0)return "";
  const avg=Number(stats.avg)||0;
  const filled=Math.max(0,Math.min(5,Math.round(avg)));
  let stars="";
  for(let n=1;n<=5;n++){
    stars+=`<span class="${n<=filled?"on":"off"}" aria-hidden="true">★</span>`;
  }
  const avgText=bn(avg.toFixed(1));
  const label=t("ratingAria",{max:bn(5),avg:avgText,count:bn(stats.count)});
  return `<span class="rate-stars" role="img" aria-label="${esc(label)}">${stars}</span><span class="rate-num">${avgText}</span><span class="rate-cnt">(${bn(stats.count)})</span>`;
}
/* Load the approved-review summary once per product refresh; errors leave the map empty. */
async function loadRatingStats(){
  if(!sb)return;
  try{
    const {data,error}=await sb.from("product_rating_stats").select("product_id,review_count,avg_rating");
    if(error)throw error;
    const next={};
    (data||[]).forEach(row=>{
      const id=Number(row.product_id);
      const count=Number(row.review_count)||0;
      const avg=Number(row.avg_rating)||0;
      if(Number.isInteger(id)&&count>0)next[id]={count,avg};
    });
    ratingStats=next;
    patchCardRatings();
  }catch(error){
    console.error("rating stats load failed:",error);
    ratingStats={};
    patchCardRatings();
  }
}
/* Update every visible card rating slot without re-rendering the grid. */
function patchCardRatings(){
  document.querySelectorAll("#grid .item[data-id], #productView .item[data-id]").forEach(card=>{
    const product=P.find(item=>String(item.id)===card.dataset.id);
    const slot=card.querySelector("[data-rate]");
    if(!product||!slot)return;
    slot.innerHTML=ratingHTML(product);
  });
}
/* কার্ডের মার্কআপ—গ্রিড ও সম্পর্কিত পণ্যের রো দুই জায়গাতেই একই */
function productCardHTML(product,extraClass){
  const name=pName(product);
  const description=pDesc(product)||pCat(product);
  return `<article class="item${extraClass?" "+extraClass:""}" data-id="${esc(product.id)}"><div class="swatch${product.img?" has":""}" style="background:${esc(product.k)}">${product.img?`<img src="${esc(product.img)}" alt="${esc(name)}" loading="lazy">`:esc(name[0])}</div>
  <div class="body"><h3><a class="pv-link" href="#product-${esc(product.id)}">${esc(name)}</a></h3><small>${esc(description)}</small>
  <div class="rate" data-rate>${ratingHTML(product)}</div>
  <div class="price">${money(product.p)}<small> / ${esc(unitLabel(product.u))}</small></div>
  <div class="incart" data-incart>${cardInCartHTML(product)}</div>
  <div class="ctl" data-ctl>${cardControlHTML(product)}</div></div></article>`;
}
/* কার্ডের কন্ট্রোল ও ইন-কার্ট লেখা; গ্রিড রিরেন্ডার ছাড়াই শুধু কার্ডটি আপডেট হয় */
function cardInCartHTML(product){
  const qty=cart[product.id];
  if(!qty)return "";
  return `${t("inCart")} · ${money(lineTotal(product,qty))}`;
}
function cardControlHTML(product){
  if(product.o)return `<button class="add" type="button" disabled>${t("outOfStock")}</button>`;
  const qty=cart[product.id];
  if(!qty)return `<button class="add" type="button" data-act="add">${t("add")}</button>`;
  return `<div class="stepper"><button type="button" data-act="dec" aria-label="${esc(t("decrease"))}">−</button><span>${esc(formatQty(qty,product.u))}</span><button type="button" data-act="inc" aria-label="${esc(t("increase"))}">+</button></div>`;
}
function refreshCardControl(id){
  const product=P.find(p=>p.id==id);
  if(!product)return;
  const nodes=[];
  const card=document.querySelector(`#grid .item[data-id="${Number(id)}"]`);
  if(card)nodes.push(card);
  document.querySelectorAll(`#productView [data-id="${Number(id)}"]`).forEach(node=>nodes.push(node));
  nodes.forEach(node=>{
    const incart=node.querySelector("[data-incart]");
    const ctl=node.querySelector("[data-ctl]");
    if(incart)incart.innerHTML=cardInCartHTML(product);
    if(ctl)ctl.innerHTML=cardControlHTML(product);
  });
}
function refreshAllCardControls(){
  const ids=new Set();
  document.querySelectorAll("#grid .item[data-id]").forEach(card=>ids.add(Number(card.dataset.id)));
  document.querySelectorAll("#productView [data-id]").forEach(node=>ids.add(Number(node.dataset.id)));
  ids.forEach(id=>refreshCardControl(id));
}
/* #grid ও #productView-এ একবারই বাঁধা শেয়ার্ড কন্ট্রোল লিসেনার */
function onProductControlClick(event){
  /* পণ্য লোড ব্যর্থ হলে দেখানো "আবার চেষ্টা করুন" বাটন—আগে এটিই দেখতে হয় */
  if(event.target.closest("#retryProducts")){
    productsState="loading";
    grid();
    refreshProducts();
    return;
  }
  const button=event.target.closest("button[data-act]");
  if(!button)return;
  const card=button.closest("[data-id]");
  if(!card)return;
  const id=Number(card.dataset.id);
  const product=P.find(p=>p.id==id);
  if(!product)return;
  const step=normalizeStep(product.s);
  const flySource=card.classList.contains("item")?null:document.querySelector("#productView .pv-slide");
  if(button.dataset.act==="add"){
    add(id,firstQtyFor(product));
    card.classList.remove("just-added");
    void card.offsetWidth;
    card.classList.add("just-added");
    setTimeout(()=>card.classList.remove("just-added"),650);
    flyToCart(card,flySource);
    announce(pName(product)+" "+t("added"));
    return;
  }
  if(button.dataset.act==="inc"){
    add(id,step);
    bumpCart();
  }else if(button.dataset.act==="dec"){
    add(id,-step);
    bumpCart();
  }
  if(cart[id])announce(pName(product)+" — "+formatQty(cart[id],product.u));
}
/* কার্ডের যেকোনো জায়গায় ট্যাপ → #product-ID; স্টেপার/বাটন/লিংক বাদ */
function onCardNavigateClick(event){
  const link=event.target.closest("a.pv-link");
  if(link){
    productNavFromSite=true;
    return;
  }
  if(event.target.closest("[data-ctl]")||event.target.closest("button")||event.target.closest("a"))return;
  const card=event.target.closest(".item");
  if(!card||!card.dataset.id)return;
  productNavFromSite=true;
  window.location.hash="#product-"+Number(card.dataset.id);
}
$("grid").addEventListener("click",onProductControlClick);
$("grid").addEventListener("click",onCardNavigateClick);

function flyToCart(card,source){
  const target=$("floatingCart");
  if(!target)return;
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){bumpCart();return;}
  const sw=source||card.querySelector(".swatch")||card;
  const a=sw.getBoundingClientRect(),t=target.getBoundingClientRect();
  const size=Math.max(44,Math.min(72,Math.round(a.width*0.45)));
  const chip=document.createElement("div");
  chip.className="fly-chip";
  chip.style.width=chip.style.height=size+"px";
  chip.style.left=(a.left+a.width/2-size/2)+"px";
  chip.style.top=(a.top+a.height/2-size/2)+"px";
  chip.innerHTML=sw.innerHTML;
  const cs=getComputedStyle(sw);
  chip.style.background=cs.backgroundColor;chip.style.color=cs.color;
  document.body.appendChild(chip);
  const dx=(t.left+t.width/2)-(a.left+a.width/2),dy=(t.top+t.height/2)-(a.top+a.height/2);
  const lift=Math.min(130,Math.abs(dy)*0.3+50);
  const anim=chip.animate([
    {transform:"translate(0,0) scale(1)",opacity:1},
    {transform:`translate(${dx*0.45}px,${dy*0.4-lift}px) scale(1.06)`,opacity:1,offset:.45},
    {transform:`translate(${dx}px,${dy}px) scale(.28)`,opacity:.15}
  ],{duration:680,easing:"cubic-bezier(.4,.05,.35,1)"});
  const done=()=>{chip.remove();bumpCart();};
  anim.onfinish=done;anim.oncancel=done;
  setTimeout(()=>{if(chip.isConnected)done()},1200);
}
function bumpCart(){
  ["floatingCart","open"].forEach(id=>{const el=$(id);if(!el)return;
    el.classList.remove("bump");void el.offsetWidth;el.classList.add("bump");
    setTimeout(()=>el.classList.remove("bump"),450);});
}
function announce(msg){const el=$("live");if(el)el.textContent=msg;}
function add(id,delta){
  const product=P.find(p=>p.id==id);
  if(!product)return;
  const next=roundQty((cart[id]||0)+delta);
  if(next<=0){
    delete cart[id];
  }else{
    cart[id]=Math.min(next,maxQtyFor(product));
  }
  render();
  refreshCardControl(id);
  saveCart();
}
function sub(){
  return Object.keys(cart).reduce((total,id)=>{
    const product=P.find(p=>p.id==id);
    return product?total+lineTotal(product,cart[id]):total;
  },0);
}
function render(){
  const ids=Object.keys(cart);
  /* যে পণ্য এখনো লোড হয়নি (সংরক্ষিত কার্ট) তার আইডি বাদ যায়, কোনো error নয় */
  const lines=ids.map(id=>{
    const product=P.find(p=>p.id==id);
    if(!product)return "";
    const qty=cart[id];
    const step=normalizeStep(product.s);
    const total=lineTotal(product,qty);
    return `<div class="line"><div><strong>${esc(pName(product))}</strong><br><small>${money(product.p)} / ${esc(unitLabel(product.u))}</small><br><b class="lt">${money(total)}</b></div>
    <div class="qty"><button type="button" data-id="${id}" data-d="${-step}" aria-label="${esc(t("decrease"))}">−</button><span>${esc(formatQty(qty,product.u))}</span><button type="button" data-id="${id}" data-d="${step}" aria-label="${esc(t("increase"))}">+</button></div></div>`;
  }).join("");
  const placeholder=t(productsState==="loading"?"cartLoading":"cartEmpty");
  $("lines").innerHTML=lines||`<div class="empty">${placeholder}</div>`;
  $("total").textContent=money(sub());
  $("cnt").textContent=bn(ids.length);
  if($("floatCnt"))$("floatCnt").textContent=bn(ids.length);
  if($("floatingCart"))$("floatingCart").hidden=!ids.length;
  if(typeof updateDeliveryProgress==="function")updateDeliveryProgress();
}
$("lines").addEventListener("click",event=>{
  const button=event.target.closest(".qty button[data-id]");
  if(!button)return;
  const delta=parseFloat(button.dataset.d);
  if(!Number.isFinite(delta))return;
  add(Number(button.dataset.id),delta);
});

function open_(){closeAcct(false);closeMenu();sum();$("drawer").classList.add("open");$("drawer").setAttribute("aria-hidden","false")}
function close_(){$("drawer").classList.remove("open");$("drawer").setAttribute("aria-hidden","true")}
$("open").onclick=open_;$("close").onclick=close_;$("floatingCart").onclick=open_;

/* মেনু */
const mm=$("mm");
function closeMenu(){mm.hidden=true;$("mbtn").setAttribute("aria-expanded","false")}
$("mbtn").onclick=e=>{e.stopPropagation();mm.hidden=!mm.hidden;$("mbtn").setAttribute("aria-expanded",String(!mm.hidden))};
mm.onclick=e=>{if(e.target.closest("a,button"))closeMenu()};
document.addEventListener("click",e=>{if(!mm.contains(e.target))closeMenu()});

/* অগ্রিম পেমেন্ট নির্বাচন */
function updateAdvancePaymentFields(){
  const pay=document.querySelector('input[name="pay"]:checked')?.value;
  const show=WALLET_PAYMENTS_ENABLED&&(pay==="বিকাশ"||pay==="নগদ");
  $("advancePaymentFields").hidden=!show;
  if(!show){$("trxid").value="";$("paidBefore").checked=false;}
}
/* Wallet options, cashback note, and advance fields follow WALLET_PAYMENTS_ENABLED */
function syncPaymentOptions(){
  const enabled=!!WALLET_PAYMENTS_ENABLED;
  const payBox=document.querySelector(".pay");
  if(payBox)payBox.classList.toggle("wallet-off",!enabled);
  document.querySelectorAll('input[name="pay"]').forEach(radio=>{
    const wallet=radio.value==="বিকাশ"||radio.value==="নগদ";
    radio.disabled=!enabled&&wallet;
  });
  if(!enabled){
    const cod=document.querySelector('input[name="pay"]');
    if(cod)cod.checked=true;
  }
  if($("payNote"))$("payNote").hidden=!enabled;
  document.querySelectorAll(".pay-soon").forEach(badge=>{badge.hidden=enabled;});
  updateAdvancePaymentFields();
}
syncPaymentOptions();
function onPaymentChange(){
  if(WALLET_PAYMENTS_ENABLED)updateAdvancePaymentFields();
  else syncPaymentOptions();
}
document.querySelectorAll('input[name="pay"]').forEach(r=>r.addEventListener("change",onPaymentChange));
/* Disabled wallet labels must not activate their radio (covers label clicks too) */
document.querySelector(".pay")?.addEventListener("click",event=>{
  if(WALLET_PAYMENTS_ENABLED)return;
  const label=event.target.closest("label");
  if(label&&label.querySelector('input[name="pay"]:disabled'))event.preventDefault();
},true);

/* অর্ডার শিট */
function deliveryFeeForSubtotal(s){return s>=FREE_DELIVERY_AT?0:(s>=DISCOUNT_AT?DISCOUNT_DELIVERY:BASE_DELIVERY)}
function deliveryFee(){return deliveryFeeForSubtotal(sub())}
function updateDeliveryProgress(){
  const s=sub(),f=deliveryFee(),saved=BASE_DELIVERY-f;let msg="";
  if(s>=FREE_DELIVERY_AT){
    msg=t("deliveryFree",{saved:money(saved)});
  }else if(s>=DISCOUNT_AT){
    msg=t("deliveryDiscount",{saved:money(saved),remain:money(FREE_DELIVERY_AT-s),maxSave:money(BASE_DELIVERY)});
  }else{
    msg=t("deliveryBase",{toDiscount:money(DISCOUNT_AT-s),base:money(BASE_DELIVERY),discounted:money(DISCOUNT_DELIVERY),toFree:money(FREE_DELIVERY_AT-s)});
  }
  const pct=Math.min(100,Math.max(0,s/FREE_DELIVERY_AT*100));
  const block=`${msg}<div class="track"><div class="fill" style="width:${pct}%"></div></div>`;
  if($("deliveryProgress"))$("deliveryProgress").innerHTML=block;
  if($("deliveryProgressCart"))$("deliveryProgressCart").innerHTML=block;
}
/* Checkout messages are tracked by I18N key so a language change can re-translate them */
function setCheckoutMessage(key,vars){
  const el=$("err");
  if(!el)return;
  el.dataset.key=key||"";
  el.dataset.vars=vars?JSON.stringify(vars):"";
  el.textContent=key?t(key,vars):"";
}
function clearCheckoutMessage(){
  setCheckoutMessage("",null);
}
function checkoutMessageKey(){
  const el=$("err");
  return el&&el.dataset.key?el.dataset.key:"";
}
function renderCheckoutMessage(){
  const el=$("err");
  if(!el)return;
  const key=el.dataset.key||"";
  let vars=null;
  if(el.dataset.vars){
    try{vars=JSON.parse(el.dataset.vars);}catch(e){vars=null;}
  }
  if(key==="errOutOfStock"){
    const id=vars&&vars.productId;
    const product=id!=null?P.find(p=>String(p.id)===String(id)):null;
    vars=Object.assign({},vars,{name:product?pName(product):t("genericProductName")});
  }
  el.textContent=key?t(key,vars):"";
}
let lastOrderDone=null;
function sum(){
  const ids=Object.keys(cart),s=sub(),f=deliveryFee(),total=s+f;
  const lines=ids.map(id=>{
    const product=P.find(p=>p.id==id);
    if(!product)return "";
    return `<div><span>${esc(pName(product))} × ${esc(formatQty(cart[id],product.u))}</span><span>${esc(money(lineTotal(product,cart[id])))}</span></div>`;
  }).join("");
  const deliveryText=f===0?esc(t("sumFree")):esc(money(f));
  $("sum").innerHTML=lines?lines+`<div><span>${esc(t("sumSubtotal"))}</span><span>${esc(money(s))}</span></div><div><span>${esc(t("sumDelivery"))}</span><span>${deliveryText}</span></div><div><span>${esc(t("sumSaving"))}</span><span>${esc(money(BASE_DELIVERY-f))}</span></div><div style="font-weight:700"><span>${esc(t("sumTotal"))}</span><span>${esc(money(total))}</span></div>`:esc(t("sumEmpty"));
  updateDeliveryProgress();
  renderOpenOrderNote();
}
function updateSheetTitle(){
  const title=$("shtitle");
  if(!title)return;
  const done=$("orderDone")&&!$("orderDone").hidden;
  title.textContent=t(done?(lastOrderDone&&lastOrderDone.mode==="appended"?"orderAddedHeading":"orderDoneTitle"):"sheetTitle");
}

function openSheet(){closeAcct(false);close_();closeMenu();resetSheetView();sum();updateCustomerAuthBox();updateSheetTitle();
  $("ov").classList.add("on");$("sheet").classList.add("on");$("sheet").setAttribute("aria-hidden","false");
  refreshOpenOrder();
  /* Google থেকে ফেরার URL-এ ত্রুটি থাকলে শিট খোলার সময় একবার দেখানো হয় */
  if(oauthErrorPending){
    oauthErrorPending=false;
    setCheckoutMessage("authFail");
  }
}
function closeSheet(){$("sheet").classList.remove("on");$("sheet").setAttribute("aria-hidden","true");if(!$("adm").classList.contains("on")&&!$("acctDrawer").classList.contains("open"))$("ov").classList.remove("on")}
$("sheetbtn").onclick=openSheet;$("mos").onclick=openSheet;$("sx").onclick=closeSheet;

/* ===== ORDER HELPERS ===== */
/* ফোন: বাংলা অঙ্ক→ইংরেজি, স্পেস/হাইফেন বাদ, +88/88 বাদ দিয়ে ১১ সংখ্যার লোকাল রূপ */
function normalizePhone(text){
  let value=en(text==null?"":String(text)).replace(/[\s-]/g,"");
  if(value.startsWith("+88"))value=value.slice(3);
  else if(value.startsWith("88"))value=value.slice(2);
  return value;
}
function jsonValue(value){
  if(typeof value!=="string")return value;
  try{return JSON.parse(value);}catch(e){return value;}
}
function jsonArray(value){
  const parsed=jsonValue(value);
  return Array.isArray(parsed)?parsed:[];
}
function orderErrorKey(code){
  switch(code){
    case "BLOCKED":return "errBlocked";
    case "TOO_MANY_UPDATES":return "errTooManyUpdates";
    case "RATE_LIMIT":return "errRateLimit";
    case "OUT_OF_STOCK":return "errOutOfStock";
    case "PRODUCT_GONE":return "errProductGone";
    case "BAD_QTY":
    case "QTY_LIMIT":return "errBadQty";
    case "BAD_PHONE":return "errPhoneInvalid";
    case "BAD_INPUT":
    case "BAD_ITEMS":return "errBadInput";
    case "AUTH_REQUIRED":return "errSignInRequired";
    case "CODE_FAIL":return "errOrderFailed";
    default:return "errOrderFailed";
  }
}
let openOrder=null,openOrderRequest=0;
function openOrderEstimate(){
  const lines=[];
  const addLine=(id,price,qty)=>{
    if(!Number.isFinite(price)||!Number.isFinite(qty)||qty<=0)return;
    const same=lines.find(line=>String(line.id)===String(id)&&line.price===price);
    if(same){
      same.qty=roundQty(same.qty+qty);
      return;
    }
    lines.push({id,price,qty});
  };
  jsonArray(openOrder&&openOrder.items).forEach(item=>{
    if(!item||typeof item!=="object")return;
    addLine(item.id,Number(item.price),Number(item.qty));
  });
  Object.keys(cart).forEach(id=>{
    const product=P.find(p=>String(p.id)===String(id));
    if(!product)return;
    addLine(product.id,Number(product.p),Number(cart[id]));
  });
  const subtotal=lines.reduce((sum,line)=>sum+Math.round(line.price*line.qty),0);
  const fee=deliveryFeeForSubtotal(subtotal);
  return {subtotal,delivery_fee:fee,total:subtotal+fee};
}
function renderOpenOrderNote(){
  const box=$("openOrderNote");
  if(!box)return;
  if(!openOrder){
    box.hidden=true;
    box.innerHTML="";
    return;
  }
  const estimate=openOrderEstimate();
  const notice=t("openOrderNotice",{code:openOrder.order_code||"",total:money(Number(openOrder.total)||0)});
  const estimateText=estimate?t("openOrderEstimate",{amount:money(estimate.total)}):"";
  box.innerHTML=`<p>${esc(notice)}</p>${estimateText?`<p>${esc(estimateText)}</p>`:""}`;
  box.hidden=false;
  const done=$("orderDone");
  if(!done||done.hidden){
    const accountName=customerUser?customerName(customerUser):"";
    fillOpenOrderField("nm",openOrder.customer_name,accountName);
    fillIfEmpty("ph",openOrder.phone);
    fillIfEmpty("ad",openOrder.address);
  }
}
async function refreshOpenOrder(){
  const request=++openOrderRequest;
  if(!sb||!customerUser){
    openOrder=null;
    renderOpenOrderNote();
    return null;
  }
  let next=null;
  try{
    const result=await sb.rpc("get_open_order");
    if(result.error)throw result.error;
    const data=jsonValue(result.data);
    next=data&&typeof data==="object"&&!Array.isArray(data)?data:null;
  }catch(e){
    console.error("open order load failed:",e);
    next=null;
  }
  if(request!==openOrderRequest)return openOrder;
  openOrder=next;
  renderOpenOrderNote();
  return openOrder;
}

let submitting=false;
/* After-hours order confirmation: in-page dialog, or native confirm() fallback */
function askAfterHours(kind){
  const key=kind==="late"||kind==="afterHoursLate"?"afterHoursLate":"afterHoursEarly";
  const dialog=$("afterHoursDialog");
  if(!dialog||typeof dialog.showModal!=="function")return Promise.resolve(window.confirm(t(key)));
  const text=$("afterHoursText"),yes=$("afterHoursYes"),no=$("afterHoursNo");
  text.textContent=t(key);
  text.dataset.i18n=key;
  if(dialog.open&&typeof dialog.close==="function")dialog.close();
  return new Promise(resolve=>{
    let done=false;
    const cleanup=()=>{
      yes.removeEventListener("click",onYes);
      no.removeEventListener("click",onNo);
      dialog.removeEventListener("cancel",onCancel);
      dialog.removeEventListener("close",onClose);
      dialog.removeEventListener("click",onBackdrop);
    };
    const settle=value=>{
      if(done)return;
      done=true;
      cleanup();
      if(dialog.open&&typeof dialog.close==="function")dialog.close();
      resolve(value);
    };
    const onYes=()=>settle(true);
    const onNo=()=>settle(false);
    const onCancel=event=>{event.preventDefault();settle(false);};
    const onClose=()=>settle(false);
    const onBackdrop=event=>{
      if(event.target!==dialog)return;
      const rect=dialog.getBoundingClientRect();
      if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)settle(false);
    };
    yes.addEventListener("click",onYes);
    no.addEventListener("click",onNo);
    dialog.addEventListener("cancel",onCancel);
    dialog.addEventListener("close",onClose);
    dialog.addEventListener("click",onBackdrop);
    dialog.showModal();
    yes.focus();
  });
}
$("order").onclick=async()=>{
  if(submitting)return;
  if(productsState!=="ready"){setCheckoutMessage("errProductsLoading");return;}
  const ids=Object.keys(cart);
  if(!ids.length){setCheckoutMessage("errCartEmpty");return}
  if(!customerUser){
    setCheckoutMessage("errSignInRequired");
    focusGoogleSignIn();
    return;
  }
  const nm=$("nm").value.trim(),ad=$("ad").value.trim();
  const ph=normalizePhone($("ph").value);
  if(!nm||!ph||!ad){setCheckoutMessage("errFieldsRequired");return}
  if(!/^01[3-9]\d{8}$/.test(ph)){setCheckoutMessage("errPhoneInvalid");return}
  clearCheckoutMessage();
  const payChoice=document.querySelector('input[name="pay"]:checked');
  const pay=WALLET_PAYMENTS_ENABLED&&payChoice?payChoice.value:"ক্যাশ অন ডেলিভারি",nt=$("nt").value.trim();
  const isWallet=pay==="বিকাশ"||pay==="নগদ",trxid=WALLET_PAYMENTS_ENABLED?$("trxid").value.trim():"",paidBefore=WALLET_PAYMENTS_ENABLED&&$("paidBefore").checked;
  if(isWallet&&(!paidBefore||!trxid)){setCheckoutMessage("errWalletPayment");return;}
  const btn=$("order");
  const restoreOrderButton=()=>{submitting=false;btn.disabled=false;btn.textContent=t("orderConfirm");};
  /* দোকান বন্ধ থাকলে (রাত ৯টার পর বা সকাল ৮টার আগে) ডেলিভারি সময়ের সম্মতি নেওয়া হয় */
  const bdHour=getBangladeshHour();
  let afterHoursKey="";
  if(bdHour>=21){
    afterHoursKey="afterHoursLate";
  }else if(bdHour<8){
    afterHoursKey="afterHoursEarly";
  }
  if(afterHoursKey){
    submitting=true;btn.disabled=true;
    if(!await askAfterHours(afterHoursKey==="afterHoursLate"?"late":"early")){
      restoreOrderButton();
      setCheckoutMessage("errAfterHoursDeclined");
      return;
    }
  }
  /* অর্ডার সার্ভারের RPC-তে পাঠানো হয়; দাম, মোট ও অর্ডার কোড সার্ভারই ঠিক করে */
  const p_items=ids.map(id=>{
    const product=P.find(p=>String(p.id)===String(id));
    return {id:product?product.id:Number(id),qty:Number(cart[id])};
  });
  submitting=true;btn.disabled=true;btn.textContent=t("orderSubmitting");
  const fail=(key,vars)=>{restoreOrderButton();setCheckoutMessage(key,vars);};
  if(!sb){fail("errNoServer");return;}
  let rpcError=null,rpcData=null;
  try{
    const result=await sb.rpc("submit_order",{
      p_name:nm,
      p_phone:ph,
      p_address:ad,
      p_payment:pay,
      p_trx_id:trxid||null,
      p_note:nt||null,
      p_paid_before:paidBefore,
      p_items
    });
    rpcError=result.error||null;
    rpcData=jsonValue(result.data);
  }catch(e){
    rpcError=e||new Error("network");
  }
  if(rpcError){
    console.error("order submit failed:",rpcError);
    const code=rpcError&&typeof rpcError.message==="string"?rpcError.message.trim():"";
    if(code==="AUTH_REQUIRED"){
      if(customerUser)setCustomerUser(null);
      fail("errSignInRequired");
      focusGoogleSignIn();
      return;
    }
    if(code==="OUT_OF_STOCK"){
      const detail=rpcError.details;
      const productId=detail&&typeof detail==="object"?detail.id:detail;
      const product=productId!=null?P.find(p=>String(p.id)===String(productId)):null;
      fail("errOutOfStock",{name:product?pName(product):t("genericProductName"),productId:product?product.id:null});
      return;
    }
    if(code==="PRODUCT_GONE"){
      fail("errProductGone");
      try{await refreshProducts();}catch(e){console.error("products refresh failed:",e);}
      sum();
      return;
    }
    fail(orderErrorKey(code));
    return;
  }
  if(!rpcData||typeof rpcData!=="object"||Array.isArray(rpcData)||!rpcData.order_code){
    console.error("order submit returned invalid data:",rpcData);
    fail("errOrderFailed");
    return;
  }
  const mode=rpcData.mode==="appended"?"appended":"created";
  const returnedTotal=Number(rpcData.total)||0;
  const updateCount=Number(rpcData.update_count)||0;
  const added=jsonArray(rpcData.added);
  /* সফল: কার্ট ও ফর্ম খালি করে সার্ভারের সংখ্যা দিয়ে কনফার্মেশন দেখান */
  cart={};render();refreshAllCardControls();
  saveCart();
  clearStore(RESUME_KEY);
  resumePending=false;
  $("nm").value="";$("ph").value="";$("ad").value="";$("nt").value="";$("trxid").value="";
  $("paidBefore").checked=false;$("advancePaymentFields").hidden=true;
  document.querySelector('input[name="pay"]').checked=true;
  close_();
  showOrderDone({
    mode,
    code:rpcData.order_code,
    phone:rpcData.phone||ph,
    total:returnedTotal,
    updateCount,
    added
  });
  submitting=false;btn.disabled=false;btn.textContent=t("orderConfirm");
  announce(mode==="appended"?t("announceOrderAdded",{n:bn(updateCount),code:rpcData.order_code}):t("announceOrderDone",{code:rpcData.order_code}));
  refreshProducts().catch(e=>console.error("products refresh failed:",e));
  refreshOpenOrder();
};
/* অর্ডার নিশ্চিত হওয়ার পর দেখানো স্ক্রিন */
function renderOrderDoneView(o){
  const mode=o&&o.mode==="appended"?"appended":"created";
  const heading=$("orderDoneHeading");
  const kicker=$("orderDoneKicker");
  const text=$("orderDoneText");
  if(heading)heading.textContent=t(mode==="appended"?"orderAddedHeading":"orderDoneHeading");
  if(kicker)kicker.textContent=mode==="appended"?t("orderAddedKicker"):"Order Confirmed";
  if(text)text.textContent=t(mode==="appended"?"orderAddedText":"orderDoneText");
  if(mode==="appended"){
    const added=jsonArray(o.added);
    const rows=added.map(item=>{
      if(!item||typeof item!=="object")return "";
      const product=P.find(p=>String(p.id)===String(item.id));
      const name=product?pName(product):(item.name||t("genericProductName"));
      const qty=formatQty(Number(item.qty)||0,item.unit||"");
      const amount=money(Math.round((Number(item.price)||0)*(Number(item.qty)||0)));
      return `<div><span>${esc(name)} × ${esc(qty)}</span><span>${esc(amount)}</span></div>`;
    }).join("");
    $("doneSummary").innerHTML=`<div><span>${esc(t("doneOrderNo"))}</span><span class="code">${esc(o.code)}</span></div>
      <div><span>${esc(t("orderAddedUpdateLabel"))}</span><span>${esc(bn(Number(o.updateCount)||0))}</span></div>
      ${rows?`<div style="font-weight:600"><span>${esc(t("orderAddedItemsLabel"))}</span><span></span></div>${rows}`:""}
      <div style="font-weight:700"><span>${esc(t("doneTotal"))}</span><span>${esc(money(Number(o.total)||0))}</span></div>`;
    return;
  }
  $("doneSummary").innerHTML=`<div><span>${esc(t("doneOrderNo"))}</span><span class="code">${esc(o.code)}</span></div>
    <div><span>${esc(t("donePhone"))}</span><span>${esc(bn(o.phone))}</span></div>
    <div style="font-weight:700"><span>${esc(t("doneTotal"))}</span><span>${esc(money(o.total))}</span></div>`;
}
function showOrderDone(o){
  lastOrderDone={
    mode:o&&o.mode==="appended"?"appended":"created",
    code:o&&o.code,
    phone:o&&o.phone,
    total:Number(o&&o.total)||0,
    updateCount:Number(o&&o.updateCount)||0,
    added:jsonArray(o&&o.added)
  };
  renderOrderDoneView(lastOrderDone);
  $("checkoutBody").hidden=true;$("orderDone").hidden=false;
  updateSheetTitle();
  $("sheet").scrollTop=0;
}
function resetSheetView(){
  if(!$("orderDone")||$("orderDone").hidden)return;
  lastOrderDone=null;
  $("orderDone").hidden=true;$("checkoutBody").hidden=false;
  updateSheetTitle();
}
$("doneClose").onclick=()=>{resetSheetView();closeSheet()};

/* নিরাপদ অনলাইন অ্যাডমিন: Supabase Auth + Database + Storage */
const SUPABASE_URL="https://gprovtkwemjpdoutcdng.supabase.co";
const SUPABASE_ANON_KEY="sb_publishable_aq6uGF_63-oEh1IHpEUcCw_Zo3D3Cmi";
const MAX_IMAGES=5;
let sb=null,adminUser=null,editing=null,adminImages=[];
const configured=()=>SUPABASE_URL.startsWith("https://")&&!SUPABASE_URL.includes("PASTE_")&&SUPABASE_ANON_KEY.length>30&&!SUPABASE_ANON_KEY.includes("PASTE_");
if(configured()&&window.supabase) sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
function adminButton(){ $("madm").textContent=adminUser?"এডমিন প্যানেল":"এডমিন লগইন"; }
async function refreshProducts(){
  if(!sb){
    skeletonMinPending=false;
    productsState="error";
    grid();
    return;
  }
  let skipSkeleton=false;
  if(skeletonMinPending){
    skipSkeleton=/^#product-\d+$/.test(INITIAL_HASH)||!!readStore(RESUME_KEY)||!!readStore(REVIEW_DRAFT_KEY);
  }
  const {data,error}=await sb.from("products").select("*").order("id");
  if(error){
    skeletonMinPending=false;
    console.error(error);
    /* পুরোনো পণ্য থাকলে সেগুলোই দেখানো থাকে; না থাকলে ত্রুটি-অবস্থা */
    if(!P.length){
      productsState="error";
      grid();
    }
    return;
  }
  if(skeletonMinPending){
    skeletonMinPending=false;
    if(!skipSkeleton){
      const remain=MIN_SKELETON_MS-(Date.now()-SKELETON_STARTED_AT);
      if(remain>0)await new Promise(resolve=>setTimeout(resolve,remain));
    }
  }
  productsState="ready";
  P=(data||[]).map(x=>{
    const im=Array.isArray(x.images)&&x.images.length?x.images:(x.image_url?[x.image_url]:[]);
    return {id:x.id,n:x.name,c:x.category,u:x.unit,p:Number(x.price),d:x.description||"",dt:x.details||"",ne:x.name_en||"",de:x.description_en||"",dte:x.details_en||"",ce:x.category_en||"",k:x.color||"#216344",img:im[0]||"",im,o:!!x.out_of_stock,s:normalizeStep(x.step),fq:Number(x.first_qty)||0};
  });
  rebuildCategoryEnMap();
  applyAll();
}
/* Admin login dialog (#loginDialog): credentials are entered in the modal form */
function openLoginDialog(message){
  $("loginEmail").value="";
  $("loginPass").value="";
  $("loginPass").type="password";
  $("loginShow").checked=false;
  $("loginErr").textContent=message||"";
  $("loginDialog").showModal();
  $("loginEmail").focus();
}
function loginAdmin(){
  if(adminUser){
    openAdm();
    return;
  }
  if(!configured()){
    openLoginDialog("অনলাইন অ্যাডমিন চালু করতে Supabase Project URL ও anon key বসাতে হবে। নিচের সেটআপ নির্দেশনা দেখুন।");
    return;
  }
  openLoginDialog("");
}
$("loginForm").addEventListener("submit",async event=>{
  event.preventDefault();
  const email=$("loginEmail").value.trim();
  const password=$("loginPass").value;
  if(!email||!password){
    $("loginErr").textContent="ইমেইল ও পাসওয়ার্ড দিন।";
    return;
  }
  $("loginErr").textContent="";
  const go=$("loginGo");
  go.disabled=true;
  go.textContent="লগইন হচ্ছে...";
  try{
    const {data,error}=await sb.auth.signInWithPassword({email,password});
    if(error||!data||!data.user){
      $("loginErr").textContent="ইমেইল বা পাসওয়ার্ড ঠিক নয়, অথবা অ্যাডমিন অনুমতি নেই।";
      return;
    }
    const {data:allowed,error:ae}=await sb.from("shop_admins").select("user_id").eq("user_id",data.user.id).maybeSingle();
    if(ae||!allowed){
      await sb.auth.signOut();
      $("loginErr").textContent="ইমেইল বা পাসওয়ার্ড ঠিক নয়, অথবা অ্যাডমিন অনুমতি নেই।";
      return;
    }
    $("loginPass").value="";
    $("loginDialog").close();
    adminUser=data.user;
    adminButton();
    await refreshProducts();
    openAdm();
  }catch(e){
    $("loginErr").textContent="ইমেইল বা পাসওয়ার্ড ঠিক নয়, অথবা অ্যাডমিন অনুমতি নেই।";
  }finally{
    go.disabled=false;
    go.textContent="লগইন";
  }
});
$("loginShow").addEventListener("change",()=>{
  $("loginPass").type=$("loginShow").checked?"text":"password";
});
$("loginCancel").addEventListener("click",()=>{
  $("loginPass").value="";
  $("loginDialog").close();
});
$("loginDialog").addEventListener("close",()=>{
  $("loginPass").value="";
});
/* ── CUSTOMER GOOGLE AUTH (CHECKOUT) ──────────────────────────
   অতিথি হিসেবে দেখা, খোঁজা, কার্ট ও #sheet—সবই সাইন ইন ছাড়া খোলা।
   শুধু অর্ডার নিশ্চিত করার সময় Google সাইন ইন লাগে। গ্রাহক লগইন
   কখনো #adm অ্যাক্সেস দেয় না—সেটি শুধু shop_admins + adminUser দিয়েই হয়। */
let customerUser=null;
let acctMsgKey="";
/* Account-drawer order history: last loaded list, state, stale-response token, owning user and open slip. */
let accountOrders=[],accountOrdersState="idle",accountOrdersRequest=0,accountOrdersUserKey="",openAccountOrder=null;
/* সাইন-ইন ফেরার মেসেজ I18N key দিয়ে চিহ্নিত হয় (authOk / authFail) */
/* Google থেকে ফেরার URL-এ error / error_description আছে কি না */
function oauthErrorInUrl(){
  try{
    const query=new URLSearchParams(window.location.search||"");
    const hash=new URLSearchParams((window.location.hash||"").replace(/^#/,""));
    return query.has("error")||query.has("error_description")||hash.has("error")||hash.has("error_description");
  }catch(e){
    return false;
  }
}
let oauthErrorPending=oauthErrorInUrl();
/* সেশন পাওয়া গেলে ঠিকানা-বার থেকে OAuth-এর অস্থায়ী অংশ মুছে ফেলা হয় */
function cleanOAuthUrl(){
  const params=new URLSearchParams(window.location.search||"");
  const hash=window.location.hash||"";
  const keys=["code","error","error_code","error_description"];
  const hasParam=keys.some(key=>params.has(key));
  const hasHash=hash.includes("access_token")||hash.includes("error");
  if(!hasParam&&!hasHash){
    /* সাইন-ইনের পর পড়ে থাকা খালি "#" ঠিকানা-বার থেকে সরানো হয় */
    if(hash==="#")history.replaceState(null,"",location.pathname+location.search);
    return;
  }
  keys.forEach(key=>params.delete(key));
  const query=params.toString();
  history.replaceState(null,"",window.location.pathname+(query?"?"+query:""));
}
function customerName(user){
  const meta=(user&&user.user_metadata)||{};
  return meta.full_name||meta.name||(user&&user.email)||"";
}
/* অ্যাকাউন্ট ড্রয়ার ও হেডার অ্যাভাটার: Google ছবি (referrer ছাড়া), না থাকলে/ব্যর্থ হলে নামের প্রথম অক্ষর। */
function accountPhotoURL(user){
  const meta=(user&&user.user_metadata)||{};
  const avatar=typeof meta.avatar_url==="string"?meta.avatar_url.trim():"";
  if(avatar)return avatar;
  return typeof meta.picture==="string"?meta.picture.trim():"";
}
function accountInitialNode(user){
  const name=(customerName(user)||"").trim()||t("customerFallback");
  const span=document.createElement("span");
  span.className="acct-initial";
  span.textContent=Array.from(name)[0]||"";
  return span;
}
function renderAccountAvatar(slot,user){
  if(!slot)return;
  slot.textContent="";
  if(!user)return;
  const photo=accountPhotoURL(user);
  if(!photo){slot.appendChild(accountInitialNode(user));return;}
  const img=document.createElement("img");
  img.alt="";
  img.decoding="async";
  img.setAttribute("referrerpolicy","no-referrer");
  img.addEventListener("error",()=>{
    if(!img.parentNode)return;
    slot.textContent="";
    slot.appendChild(accountInitialNode(user));
  },{once:true});
  img.src=photo;
  slot.appendChild(img);
}
const GUEST_AVATAR_HTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="3.5"/><path d="M5.2 20a6.8 6.8 0 0 1 13.6 0"/></svg>';
function setAccountMessage(key){
  acctMsgKey=key||"";
  const el=$("acctMsg");
  if(el)el.textContent=acctMsgKey?t(acctMsgKey):"";
}
/* অ্যাকাউন্ট ড্রয়ারের অর্ডার ইতিহাস: শুধু প্রদর্শন, কোনো ডেটা বদলায় না। */
const ACCT_ORDER_STATUS_KEYS={Pending:"accountOrderStatusPending",Confirmed:"accountOrderStatusConfirmed",Delivered:"accountOrderStatusDelivered",Cancelled:"accountOrderStatusCancelled"};
const ACCT_PAYMENT_KEYS={"ক্যাশ অন ডেলিভারি":"payCod","cash on delivery":"payCod","cod":"payCod","বিকাশ":"payBkash","bkash":"payBkash","নগদ":"payNagad","nagad":"payNagad"};
function accountUserKey(user){
  if(!user)return "";
  if(user.id!=null)return "id:"+String(user.id);
  if(user.email)return "email:"+String(user.email);
  return user;
}
function accountOrderStatusKey(o){
  const raw=o&&typeof o.status==="string"?o.status.trim():"";
  if(!raw)return "";
  if(Object.prototype.hasOwnProperty.call(ACCT_ORDER_STATUS_KEYS,raw))return raw;
  const lower=raw.toLowerCase();
  return Object.keys(ACCT_ORDER_STATUS_KEYS).find(key=>key.toLowerCase()===lower)||"";
}
function accountPaymentLabel(value){
  const raw=value==null?"":String(value).trim();
  const lower=raw.toLowerCase();
  const key=Object.prototype.hasOwnProperty.call(ACCT_PAYMENT_KEYS,lower)?ACCT_PAYMENT_KEYS[lower]:"";
  return key?t(key):raw;
}
function accountOrderDate(value){
  if(!value)return "";
  const date=new Date(value);
  if(isNaN(date.getTime()))return String(value);
  try{
    return date.toLocaleDateString(dateLocale(),{day:"numeric",month:"short",year:"numeric",timeZone:"Asia/Dhaka"});
  }catch(e){
    return String(value);
  }
}
function accountOrderItemName(item){
  const stored=item&&typeof item.name==="string"?item.name:"";
  if(lang==="en"&&item&&item.id!=null){
    const product=P.find(p=>String(p.id)===String(item.id));
    if(product&&typeof product.ne==="string"&&product.ne.trim())return product.ne;
  }
  return stored;
}
function accountOrderSlipHTML(o,index){
  const status=accountOrderStatusKey(o);
  const rawStatus=o&&o.status!=null?String(o.status).trim():"";
  const statusText=status?t(ACCT_ORDER_STATUS_KEYS[status]):rawStatus;
  const updateRaw=Number(o.update_count);
  const updateCount=Number.isFinite(updateRaw)&&updateRaw>0?Math.floor(updateRaw):0;
  const code=o.order_code==null?"":String(o.order_code);
  const total=Number(o.total);
  const subtotal=Number(o.subtotal);
  const fee=Number(o.delivery_fee);
  const items=jsonArray(o.items).filter(item=>item&&typeof item==="object"&&!Array.isArray(item));
  const itemRows=items.map(item=>{
    const name=accountOrderItemName(item);
    const qtyRaw=Number(item.qty),priceRaw=Number(item.price);
    const qty=formatQty(Number.isFinite(qtyRaw)?qtyRaw:0,item.unit||"");
    const amount=money(Math.round((Number.isFinite(priceRaw)?priceRaw:0)*(Number.isFinite(qtyRaw)?qtyRaw:0)));
    return `<div class="acct-order-item"><span class="acct-order-name">${esc(name)}</span><span class="acct-order-amt">${esc(amount)}</span><span class="acct-order-qty">${esc(qty)}</span></div>`;
  }).join("");
  const feeText=Number.isFinite(fee)&&fee>0?money(fee):t("sumFree");
  const open=openAccountOrder===index;
  const detailId="acctOrderDetail-"+index;
  return `<article class="acct-order${open?" open":""}">
    <button type="button" class="acct-order-btn" data-acct-order-toggle="${index}" aria-expanded="${open?"true":"false"}" aria-controls="${detailId}">
      <span class="acct-order-row acct-order-top"><span class="acct-order-code">${esc(code)}</span><span class="acct-order-total">${esc(money(Number.isFinite(total)?total:0))}</span></span>
      <span class="acct-order-row acct-order-meta"><span class="acct-order-date">${esc(accountOrderDate(o.created_at))}</span>${statusText?`<span class="acct-order-status st-${status?status.toLowerCase():"unknown"}">${esc(statusText)}</span>`:""}</span>
      ${updateCount>0?`<span class="acct-order-upd">${esc(t("accountOrderUpdated",{count:bn(updateCount)}))}</span>`:""}
    </button>
    <div class="acct-order-detail" id="${detailId}"${open?"":" hidden"}>
      ${itemRows?`<div class="acct-order-items">${itemRows}</div>`:""}
      <div class="acct-order-sums">
        <div><span>${esc(t("sumSubtotal"))}</span><span>${esc(money(Number.isFinite(subtotal)?subtotal:0))}</span></div>
        <div><span>${esc(t("sumDelivery"))}</span><span>${esc(feeText)}</span></div>
        <div class="acct-order-grand"><span>${esc(t("sumTotal"))}</span><span>${esc(money(Number.isFinite(total)?total:0))}</span></div>
        <div class="acct-order-pay"><span>${esc(t("infoPayment"))}</span><span>${esc(accountPaymentLabel(o.payment_method))}</span></div>
      </div>
    </div>
  </article>`;
}
function renderAccountOrders(){
  const list=$("acctOrderList");
  if(!list)return;
  if(!customerUser||accountOrdersState==="idle"){list.innerHTML="";return;}
  if(accountOrdersState==="loading"){
    list.innerHTML=`<p class="acct-order-state" role="status">${esc(t("accountOrdersLoading"))}</p>`;
    return;
  }
  if(accountOrdersState==="error"){
    list.innerHTML=`<div class="acct-order-state acct-order-err" role="alert"><p>${esc(t("accountOrdersError"))}</p><button type="button" class="acct-retry" data-acct-orders-retry>${esc(t("retry"))}</button></div>`;
    return;
  }
  if(!accountOrders.length){
    list.innerHTML=`<p class="acct-order-state">${esc(t("accountOrdersEmpty"))}</p>`;
    return;
  }
  list.innerHTML=accountOrders.map(accountOrderSlipHTML).join("");
}
function resetAccountOrders(){
  accountOrdersRequest++;
  accountOrders=[];
  accountOrdersState="idle";
  openAccountOrder=null;
}
async function loadAccountOrders(){
  const request=++accountOrdersRequest;
  openAccountOrder=null;
  accountOrders=[];
  if(!customerUser){
    accountOrdersState="idle";
    renderAccountOrders();
    return;
  }
  const owner=accountOrdersUserKey;
  accountOrdersState="loading";
  renderAccountOrders();
  if(!sb){
    accountOrdersState="error";
    renderAccountOrders();
    return;
  }
  try{
    const result=await sb.rpc("get_my_orders");
    if(request!==accountOrdersRequest||owner!==accountOrdersUserKey||!customerUser)return;
    if(result&&result.error)throw result.error;
    const parsed=jsonValue(result?result.data:null);
    if(!Array.isArray(parsed))throw new Error("Invalid order history response");
    if(request!==accountOrdersRequest||owner!==accountOrdersUserKey||!customerUser)return;
    accountOrders=parsed.filter(o=>o&&typeof o==="object"&&!Array.isArray(o));
    accountOrdersState=accountOrders.length?"ready":"empty";
  }catch(e){
    if(request!==accountOrdersRequest||owner!==accountOrdersUserKey||!customerUser)return;
    console.error("account orders load failed:",e);
    accountOrders=[];
    accountOrdersState="error";
  }
  renderAccountOrders();
}
function updateAccountUI(){
  const btn=$("acctBtn"),slot=$("acctBtnAvatar"),drawer=$("acctDrawer");
  const who=$("acctWho"),guest=$("acctGuest"),signed=$("acctSigned"),photo=$("acctPhoto");
  if(btn){
    btn.classList.toggle("signed-in",!!customerUser);
    if(slot){
      renderAccountAvatar(slot,customerUser);
      if(!customerUser)slot.innerHTML=GUEST_AVATAR_HTML;
    }
  }
  if(!drawer||!who||!guest||!signed||!photo)return;
  const nameEl=$("acctName"),emailEl=$("acctEmail");
  if(customerUser){
    const name=customerName(customerUser)||t("customerFallback");
    const email=customerUser.email||"";
    who.hidden=false;guest.hidden=true;signed.hidden=false;
    renderAccountAvatar(photo,customerUser);
    nameEl.textContent=name;
    emailEl.textContent=email;
    emailEl.hidden=!email;
    setAccountMessage("");
  }else{
    who.hidden=true;guest.hidden=false;signed.hidden=true;
    nameEl.textContent="";
    emailEl.textContent="";
    emailEl.hidden=true;
    photo.textContent="";
    setAccountMessage(acctMsgKey);
  }
  renderAccountOrders();
  const active=document.activeElement;
  const focusInside=!!(active&&drawer.contains(active)&&active.offsetParent!==null);
  if(drawer.classList.contains("open")&&!focusInside){
    const target=customerUser?$("acctSignOut"):$("acctGoogle");
    if(target)try{target.focus({preventScroll:true});}catch(e){target.focus();}
  }
}
function updateCustomerAuthBox(){
  const note=$("custAuthNote"),btn=$("googleSignIn"),who=$("custAuthUser");
  if(!note||!btn||!who)return;
  if(customerUser){
    const name=customerName(customerUser);
    note.hidden=true;btn.hidden=true;who.hidden=false;
    $("custName").textContent=name||t("customerFallback");
    const email=customerUser.email||"";
    $("custEmail").textContent=email&&email!==name?email:"";
    $("custEmail").hidden=!$("custEmail").textContent;
    if($("nm")&&!$("nm").value.trim())$("nm").value=name||"";
  }else{
    note.hidden=false;btn.hidden=false;who.hidden=true;
    $("custName").textContent="";$("custEmail").textContent="";
  }
}
function setCustomerUser(user){
  const next=user||null;
  const nextKey=accountUserKey(next);
  if(nextKey!==accountOrdersUserKey){
    accountOrdersUserKey=nextKey;
    resetAccountOrders();
  }
  customerUser=next;
  updateCustomerAuthBox();
  updateAccountUI();
  if(typeof syncReviewAuthUI==="function")syncReviewAuthUI();
  /* সেশন দেরিতে এলে খোলা শিটের ব্যর্থ বার্তাটি সফল বার্তায় বদলে যায় */
  if(customerUser&&$("sheet").classList.contains("on")&&checkoutMessageKey()==="authFail"){
    setCheckoutMessage("authOk");
  }
  refreshOpenOrder();
}
/* অর্ডার গেটে সাইন-ইন বাটনটি সাময়িকভাবে হাইলাইট ও ফোকাস করা হয় */
function focusGoogleSignIn(){
  const btn=$("googleSignIn");
  if(!btn)return;
  btn.classList.add("attention");
  try{btn.focus({preventScroll:false});}catch(e){btn.focus();}
  clearTimeout(focusGoogleSignIn.timer);
  focusGoogleSignIn.timer=setTimeout(()=>btn.classList.remove("attention"),4000);
}
async function startGoogleSignIn(withCheckoutResume=true){
  /* অ্যাকাউন্ট ড্রয়ার একই startGoogleSignIn(false) পথ ব্যবহার করে; ব্যর্থ বার্তা ড্রয়ারের ভিতরে দেখায় */
  const accountMode=!withCheckoutResume&&$("acctDrawer")&&$("acctDrawer").classList.contains("open");
  const btn=accountMode?$("acctGoogle"):$("googleSignIn");
  if(!sb){
    if(withCheckoutResume)setCheckoutMessage("errGoogleUnavailable");
    else if(accountMode)setAccountMessage("errGoogleUnavailable");
    return false;
  }
  /* চেকআউট থেকে গেলে ফর্ম ও পেমেন্ট পছন্দ সংরক্ষণ; TrxID কখনো সংরক্ষণ হয় না */
  if(withCheckoutResume){
    const payChoice=document.querySelector('input[name="pay"]:checked');
    writeStore(RESUME_KEY,{ts:Date.now(),name:$("nm").value,phone:$("ph").value,address:$("ad").value,note:$("nt").value,pay:payChoice?payChoice.value:""});
  }
  if(btn){
    btn.disabled=true;
    btn.textContent=t("authRedirecting");
  }
  try{
    const {error}=await sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin+window.location.pathname}});
    if(error){
      if(btn){
        btn.disabled=false;
        btn.textContent=t("authGoogle");
      }
      if(withCheckoutResume)setCheckoutMessage("errGoogleStart");
      else if(accountMode)setAccountMessage("errGoogleStart");
      return false;
    }
    return true;
  }catch(e){
    if(btn){
      btn.disabled=false;
      btn.textContent=t("authGoogle");
    }
    if(withCheckoutResume)setCheckoutMessage("errGoogleStart");
    else if(accountMode)setAccountMessage("errGoogleStart");
    return false;
  }
}
function openAcct(){
  const drawer=$("acctDrawer"),btn=$("acctBtn");
  if(!drawer||!btn)return;
  close_();
  closeSheet();
  closeAdm();
  closeMenu();
  setAccountMessage("");
  $("ov").classList.add("on");
  drawer.classList.add("open");
  drawer.setAttribute("aria-hidden","false");
  btn.setAttribute("aria-expanded","true");
  updateAccountUI();
  if(customerUser)loadAccountOrders();
  const target=$("acctClose");
  if(target)try{target.focus({preventScroll:true});}catch(e){target.focus();}
}
function closeAcct(restoreFocus=true){
  const drawer=$("acctDrawer"),btn=$("acctBtn");
  if(!drawer)return;
  const wasOpen=drawer.classList.contains("open");
  drawer.classList.remove("open");
  drawer.setAttribute("aria-hidden","true");
  if(btn)btn.setAttribute("aria-expanded","false");
  if(!$("sheet").classList.contains("on")&&!$("adm").classList.contains("on"))$("ov").classList.remove("on");
  if(wasOpen&&restoreFocus&&btn){
    try{btn.focus({preventScroll:true});}catch(e){btn.focus();}
  }
}
async function signOutCustomer(btn){
  if(!sb){setCustomerUser(null);return;}
  if(btn)btn.disabled=true;
  try{await sb.auth.signOut();}catch(e){}
  if(btn)btn.disabled=false;
  setCustomerUser(null);
  /* অ্যাডমিন ও গ্রাহক একই Supabase সেশন ভাগ করেন */
  if(adminUser){adminUser=null;adminButton();if($("adm").classList.contains("on"))closeAdm();}
  setCheckoutMessage("msgSignedOut");
}
if($("googleSignIn"))$("googleSignIn").onclick=()=>{startGoogleSignIn(true);};
if($("custSignOut"))$("custSignOut").onclick=()=>signOutCustomer($("custSignOut"));
if($("acctSignOut"))$("acctSignOut").onclick=()=>signOutCustomer($("acctSignOut"));
if($("acctGoogle"))$("acctGoogle").onclick=()=>{setAccountMessage("");startGoogleSignIn(false);};
if($("acctBtn"))$("acctBtn").onclick=openAcct;
if($("acctClose"))$("acctClose").onclick=()=>closeAcct();
if($("acctOrderList"))$("acctOrderList").addEventListener("click",event=>{
  const retry=event.target.closest?event.target.closest("[data-acct-orders-retry]"):null;
  if(retry){loadAccountOrders();return;}
  const toggle=event.target.closest?event.target.closest("[data-acct-order-toggle]"):null;
  if(!toggle)return;
  const index=Number(toggle.getAttribute("data-acct-order-toggle"));
  if(!Number.isInteger(index))return;
  const next=openAccountOrder===index?null:index;
  openAccountOrder=next;
  $("acctOrderList").querySelectorAll("[data-acct-order-toggle]").forEach(btn=>{
    const isOpen=Number(btn.getAttribute("data-acct-order-toggle"))===next;
    btn.setAttribute("aria-expanded",String(isOpen));
    const slip=btn.closest(".acct-order");
    if(slip)slip.classList.toggle("open",isOpen);
    const detail=btn.getAttribute("aria-controls")?document.getElementById(btn.getAttribute("aria-controls")):null;
    if(detail)detail.hidden=!isOpen;
  });
});
if(sb){
  sb.auth.getSession().then(async({data})=>{
    const u=data&&data.session?data.session.user:null;
    setCustomerUser(u);
    sessionChecked=true;
    /* প্রথম সেশন (বা বাতিল হয়ে ফেরা) দেখা গেলেই ঠিকানা-বার পরিষ্কার */
    cleanOAuthUrl();
    maybeResumeReview();
    if(u){
      const {data:a}=await sb.from("shop_admins").select("user_id").eq("user_id",u.id).maybeSingle();
      if(a){adminUser=u;adminButton();}
    }
  });
  sb.auth.onAuthStateChange((event,session)=>{
    setCustomerUser(session?session.user:null);
  });
}
updateCustomerAuthBox();
updateAccountUI();
/* সাইন-ইনের আগে সংরক্ষণ করা ফর্ম ফিরিয়ে আনা; মেয়াদ ১৫ মিনিট, একবারই চলে */
function fillIfEmpty(id,value){
  const el=$(id);
  if(!el)return;
  if(typeof value!=="string")return;
  if(!value.trim())return;
  if(el.value.trim())return;
  el.value=value;
}
/* খালি থাকলে (বা অ্যাকাউন্টের অটো-নাম থাকলে) খোলা অর্ডারের তথ্য বসে; ব্যবহারকারীর লেখা মুছে যায় না */
function fillOpenOrderField(id,value,replaceValue){
  const el=$(id);
  if(!el)return;
  if(typeof value!=="string")return;
  if(!value.trim())return;
  const current=el.value.trim();
  if(current&&current!==replaceValue)return;
  el.value=value;
}
function restorePayment(value){
  if(!value)return;
  const radios=[...document.querySelectorAll('input[name="pay"]')];
  const match=radios.find(radio=>radio.value===value&&!radio.disabled);
  const fallback=radios.find(radio=>!radio.disabled)||radios[0];
  if(match)match.checked=true;
  else if(fallback)fallback.checked=true;
  updateAdvancePaymentFields();
}
function resumeAfterSignIn(){
  if(!resumePending)return;
  resumePending=false;
  const saved=readStore(RESUME_KEY);
  clearStore(RESUME_KEY);
  if(!saved||typeof saved!=="object")return;
  const ts=Number(saved.ts);
  if(!Number.isFinite(ts))return;
  if(Date.now()-ts>RESUME_MAX_AGE)return;
  fillIfEmpty("nm",saved.name);
  fillIfEmpty("ph",saved.phone);
  fillIfEmpty("ad",saved.address);
  fillIfEmpty("nt",saved.note);
  restorePayment(saved.pay);
  openSheet();
  setCheckoutMessage(customerUser?"authOk":"authFail");
}
function applyAll(){
  rebuildCategoryEnMap();
  for(const id of Object.keys(cart)){
    const product=P.find(p=>p.id==id);
    if(!product){
      delete cart[id];
      continue;
    }
    const step=normalizeStep(product.s);
    const qty=cart[id];
    const steps=Math.ceil(roundQty(qty/step));
    const adjusted=roundQty(steps*step);
    if(adjusted!==qty){
      cart[id]=Math.min(adjusted,maxQtyFor(product));
    }
  }
  renderHeroChips();
  grid();
  render();
  updateResultsBar();
  resumeAfterSignIn();
  routeFromHash();
  maybeResumeReview();
  loadRatingStats();
}
function aList(){
  renderCategoryChips();
  renderEnCategoryChips();
  const missingEn=P.filter(x=>!(typeof x.ne==="string"&&x.ne.trim())).length;
  const pendingBox=$("aenPending");
  if(pendingBox){
    pendingBox.hidden=missingEn<=0;
    pendingBox.textContent=missingEn>0?"ইংরেজি নাম বাকি: "+bnDigits(missingEn)+" টি":"";
  }
  $("alist").innerHTML=P.length?P.map(x=>{
    const step=normalizeStep(x.s);
    const stepNote=step!==1?" · "+STR.step+": "+esc(formatQtyBn(step,x.u)):"";
    const firstNote=x.fq>0?" · প্রথমবার: "+esc(formatQtyBn(x.fq,x.u)):"";
    const imNote=x.im&&x.im.length>1?" · ছবি: "+bnDigits(x.im.length):"";
    const hasEn=typeof x.ne==="string"&&x.ne.trim();
    const enBadge=hasEn?'<span class="badge ok">EN ✓</span>':"";
    return `<div class="arow">${x.img?`<img src="${esc(x.img)}" alt="">`:`<span class="th" style="background:${esc(x.k)}">${esc(x.n[0])}</span>`}<div class="t"><strong>${esc(x.n)}</strong>${x.o?'<span class="badge off">স্টক শেষ</span>':'<span class="badge ok">স্টকে আছে</span>'}${enBadge}<br><small>${bnDigits(x.p)} টাকা / ${esc(x.u)}, ${esc(x.c)}${stepNote}${firstNote}${imNote}</small></div><button class="ib" data-e="${x.id}">সম্পাদনা</button><button class="ib" data-x="${x.id}">মুছুন</button></div>`;
  }).join(""):'<p class="empty">তালিকা খালি।</p>';
}

/* ── ADMIN STEP & PRICE HELPERS ───────────────────────────────
   #apLabel / #auHint / #astep / #astepPreview /
   #afirst / #afirstPreview | index.html
   অ্যাডমিন কেজি-পণ্যে গ্রাম, লিটার-পণ্যে মিলি লিখবেন; সংরক্ষণ হয় কেজি/লিটারে। */
let adminUnitClass="plain";
function unitClass(unit){
  return isMeasureUnit(unit)?"measure":"plain";
}
function updateUnitHints(){
  const unit=$("au").value;
  renderStepChips();
  if(unit===STR.kg){
    $("apLabel").textContent="দাম (টাকা) — প্রতি ১ কেজির দাম";
    $("auHint").textContent="খোলা বিক্রির জন্য প্রতি ১ কেজির দাম দিন। প্যাকেটজাত পণ্য হলে একক পিস/প্যাকেট/বোতল বেছে নিন।";
    $("astepLabel").textContent="পরিমাণের ধাপ (গ্রামে)";
    $("afirstLabel").textContent="প্রথমবার যোগের পরিমাণ (গ্রামে, ঐচ্ছিক)";
  }else if(unit===STR.liter){
    $("apLabel").textContent="দাম (টাকা) — প্রতি ১ লিটারের দাম";
    $("auHint").textContent="খোলা বিক্রির জন্য প্রতি ১ লিটারের দাম দিন। প্যাকেটজাত পণ্য হলে একক পিস/প্যাকেট/বোতল বেছে নিন।";
    $("astepLabel").textContent="পরিমাণের ধাপ (মিলিতে)";
    $("afirstLabel").textContent="প্রথমবার যোগের পরিমাণ (মিলিতে, ঐচ্ছিক)";
  }else{
    $("apLabel").textContent="দাম (টাকা) — প্রতিটি "+unit+"-এর দাম";
    $("auHint").textContent="";
    $("astepLabel").textContent="পরিমাণের ধাপ (সংখ্যা)";
    $("afirstLabel").textContent="প্রথমবার যোগের পরিমাণ (সংখ্যা, ঐচ্ছিক)";
  }
}
function updateStepPreview(){
  const unit=$("au").value;
  const step=parseStepValue(inputToQty($("astep").value,unit));
  const stepBox=$("astepPreview");
  if(step===null){
    stepBox.textContent="সঠিক সংখ্যা দিন (গ্রাম/মিলির ক্ষেত্রে ৫০ বা তার বেশি, ১০ এর গুণিতক, যেমন ৫০, ১০০, ২৫০; অন্যথায় ০.০৫ থেকে ৯৯৯)";
    stepBox.classList.add("bad");
  }else{
    stepBox.textContent="ক্রেতা প্রতিবার বাড়াবে/কমাবে: "+formatQtyBn(step,unit);
    stepBox.classList.remove("bad");
  }
  const firstBox=$("afirstPreview");
  const firstText=$("afirst").value.trim();
  if(!firstText){
    firstBox.textContent="খালি থাকলে প্রথমবার "+formatQtyBn(firstQtyFor({s:step,fq:0}),unit)+" যোগ হবে";
    firstBox.classList.remove("bad");
    return;
  }
  const first=parseStepValue(inputToQty(firstText,unit));
  if(step===null||first===null||Math.abs(first/step-Math.round(first/step))>1e-9){
    firstBox.textContent="ধাপের গুণিতক হতে হবে।";
    firstBox.classList.add("bad");
    return;
  }
  firstBox.textContent="প্রথমবার যোগ হবে: "+formatQtyBn(first,unit);
  firstBox.classList.remove("bad");
}
$("astep").addEventListener("input",updateStepPreview);
$("afirst").addEventListener("input",updateStepPreview);
$("au").addEventListener("change",()=>{
  const unit=$("au").value;
  const nextClass=unitClass(unit);
  if(nextClass!==adminUnitClass){
    $("astep").value=nextClass==="measure"?"1000":"1";
    $("afirst").value="";
  }
  adminUnitClass=nextClass;
  updateUnitHints();
  updateStepPreview();
});
updateUnitHints();
updateStepPreview();

/* ── ADMIN CHIPS ──────────────────────────────────────────────
   #acChips / #astepChips / #afirstChips | index.html
   ডেটালিস্টের বদলে সবসময় দেখা যায় এমন চিপ—মোবাইলেও সহজে ট্যাপ করা যায়। */
function renderCategoryChips(){
  const box=$("acChips");
  if(!box)return;
  const current=$("ac").value.trim();
  const list=cats().sort((a,b)=>a.localeCompare(b,"bn"));
  box.innerHTML=list.map(c=>`<button type="button" class="chip${c===current?" selected":""}" data-v="${esc(c)}">${esc(c)}</button>`).join("");
}
/* একক অনুযায়ী ধাপের প্রিসেট: কেজি/লিটারে গ্রাম/মিলি, অন্যগুলোতে সরাসরি সংখ্যা */
function getStepPresets(unit){
  const measure=isMeasureUnit(unit);
  const values=measure?[50,100,250,500,1000,2000,5000]:[1,2,6,12];
  return values.map(v=>({
    v,
    label:measure?formatQtyBn(v/1000,unit):bnDigits(v)+" "+unit
  }));
}
/* ইনপুটে লেখা মানের সঙ্গে চিপের মান মিললে চিপটি হাইলাইট হয় */
function chipIsSelected(input,value){
  const typed=input.value.trim();
  if(value==="")return typed==="";
  if(!typed)return false;
  return String(Number(en(typed)))===String(value);
}
function renderStepChips(){
  const presets=getStepPresets($("au").value);
  $("astepChips").innerHTML=presets.map(p=>`<button type="button" class="chip${chipIsSelected($("astep"),p.v)?" selected":""}" data-v="${p.v}">${esc(p.label)}</button>`).join("");
  const auto=`<button type="button" class="chip${chipIsSelected($("afirst"),"")?" selected":""}" data-v="">স্বয়ংক্রিয়</button>`;
  $("afirstChips").innerHTML=auto+presets.map(p=>`<button type="button" class="chip${chipIsSelected($("afirst"),p.v)?" selected":""}" data-v="${p.v}">${esc(p.label)}</button>`).join("");
}
/* চিপে ক্লিক করলে ইনপুটে মান বসে এবং বিদ্যমান প্রিভিউ আপডেট হয় */
function applyChipValue(inputId,value){
  $(inputId).value=value;
  $(inputId).dispatchEvent(new Event("input",{bubbles:true}));
}
$("acChips").addEventListener("click",event=>{
  const chip=event.target.closest(".chip");
  if(!chip)return;
  $("ac").value=chip.dataset.v||"";
  renderCategoryChips();
  prefillEnCategory();
});
$("astepChips").addEventListener("click",event=>{
  const chip=event.target.closest(".chip");
  if(!chip)return;
  applyChipValue("astep",chip.dataset.v||"");
});
$("afirstChips").addEventListener("click",event=>{
  const chip=event.target.closest(".chip");
  if(!chip)return;
  applyChipValue("afirst",chip.dataset.v||"");
});
/* ── ADMIN ENGLISH FIELDS ─────────────────────────────────────
   #anen / #acen / #acenChips / #adnen / #adten / #aenPending | index.html
   অ্যাডমিনের ঐচ্ছিক ইংরেজি তথ্য; খালি থাকলে ক্রেতা বাংলা লেখাই দেখবে। */
function englishCategoryNames(){
  const names=new Set();
  P.forEach(x=>{
    const ce=typeof x.ce==="string"?x.ce.trim():"";
    if(ce)names.add(ce);
  });
  Object.keys(categoryEnMap).forEach(cat=>{
    const value=categoryEnMap[cat];
    if(value)names.add(value);
  });
  return [...names].sort((a,b)=>a.localeCompare(b,"en"));
}
function renderEnCategoryChips(){
  const box=$("acenChips");
  if(!box)return;
  const current=$("acen").value.trim();
  box.innerHTML=englishCategoryNames().map(value=>`<button type="button" class="chip${value===current?" selected":""}" data-v="${esc(value)}">${esc(value)}</button>`).join("");
}
/* Fill #acen from the category map only when it is empty; never overwrite typed text. */
function prefillEnCategory(){
  const input=$("acen");
  if(!input)return;
  const mapped=categoryEnMap[$("ac").value.trim()];
  if(!input.value.trim()&&mapped)input.value=mapped;
  renderEnCategoryChips();
}
$("acenChips").addEventListener("click",event=>{
  const chip=event.target.closest(".chip");
  if(!chip)return;
  $("acen").value=chip.dataset.v||"";
  renderEnCategoryChips();
});
$("acen").addEventListener("input",renderEnCategoryChips);
$("ac").addEventListener("input",()=>{
  renderCategoryChips();
  prefillEnCategory();
});
$("astep").addEventListener("input",renderStepChips);
$("afirst").addEventListener("input",renderStepChips);

/* স্টক সুইচ: স্পেস নিজে থেকেই কাজ করে, এন্টার দিয়েও বদলানো যায় */
$("as").addEventListener("keydown",event=>{
  if(event.key!=="Enter")return;
  event.preventDefault();
  $("as").checked=!$("as").checked;
});

function revokeAdminImage(item){
  if(item&&item.preview)URL.revokeObjectURL(item.preview);
}
function renderAdminImages(){
  const box=$("aimgs");
  if(!box)return;
  box.innerHTML=adminImages.map((item,i)=>{
    const src=item.url||item.preview||"";
    const alt="পণ্যের ছবি "+bnDigits(i+1);
    return `<div class="img-thumb">${i===0?'<span class="img-cover-tag">কভার</span>':""}<img src="${esc(src)}" alt="${esc(alt)}"><button type="button" class="img-remove" data-rm="${i}" aria-label="ছবি সরান">×</button><button type="button" class="img-cover-btn" data-cover="${i}"${i===0?" hidden":""}>কভার করুন</button></div>`;
  }).join("");
}
$("aimgs").addEventListener("click",event=>{
  const coverBtn=event.target.closest("button[data-cover]");
  if(coverBtn){
    const index=Number(coverBtn.dataset.cover);
    if(!Number.isInteger(index)||index<=0||index>=adminImages.length)return;
    const moved=adminImages.splice(index,1)[0];
    adminImages.unshift(moved);
    renderAdminImages();
    return;
  }
  const removeBtn=event.target.closest("button[data-rm]");
  if(!removeBtn)return;
  const index=Number(removeBtn.dataset.rm);
  if(!Number.isInteger(index)||index<0||index>=adminImages.length)return;
  const removed=adminImages.splice(index,1)[0];
  revokeAdminImage(removed);
  renderAdminImages();
});
function resetForm(){
  editing=null;
  adminImages.forEach(revokeAdminImage);
  adminImages=[];
  ["an","ac","ap","ad2","adt","anen","acen","adnen","adten"].forEach(i=>$(i).value="");
  $("ai").value="";
  $("au").value="পিস";
  adminUnitClass=unitClass($("au").value);
  $("astep").value="1";
  $("afirst").value="";
  updateUnitHints();
  updateStepPreview();
  renderCategoryChips();
  renderEnCategoryChips();
  $("as").checked=true;
  renderAdminImages();
  $("aft").textContent="নতুন পণ্য যোগ করুন";
  $("asave").textContent="তালিকায় যোগ করুন";
  $("acancel").hidden=true;
  $("aerr").textContent="";
}

$("acancel").onclick=resetForm;
$("alist").onclick=e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.e){
    const x=P.find(p=>p.id==b.dataset.e);
    editing=x.id;
    adminImages.forEach(revokeAdminImage);
    adminImages=(x.im||[]).map(url=>({url}));
    $("an").value=x.n;
    $("ac").value=x.c;
    $("ap").value=x.p;
    $("au").value=x.u;
    adminUnitClass=unitClass(x.u);
    updateUnitHints();
    $("astep").value=qtyToInput(normalizeStep(x.s),x.u);
    $("afirst").value=x.fq>0?qtyToInput(x.fq,x.u):"";
    updateStepPreview();
    renderCategoryChips();
    renderStepChips();
    $("ad2").value=x.d||"";
    $("adt").value=x.dt||"";
    $("anen").value=x.ne||"";
    $("acen").value=x.ce||"";
    $("adnen").value=x.de||"";
    $("adten").value=x.dte||"";
    renderEnCategoryChips();
    $("as").checked=!x.o;
    renderAdminImages();
    $("aft").textContent="সম্পাদনা: "+x.n;
    $("asave").textContent="পরিবর্তন সংরক্ষণ";
    $("acancel").hidden=false;
    $("an").scrollIntoView({block:"center"});
    return;
  }
  if(b.dataset.x){if(b.dataset.s){(async()=>{const {error}=await sb.from("products").delete().eq("id",b.dataset.x);if(error){$("aerr").textContent="মুছতে সমস্যা: "+error.message;return;}P=P.filter(p=>p.id!=b.dataset.x);if(editing==b.dataset.x)resetForm();applyAll();aList();})();}else{b.dataset.s=1;b.textContent="নিশ্চিত? মুছুন";}}
};
function shrink(f){return new Promise(res=>{const i=new Image();i.onload=()=>{const s=Math.min(1,1000/Math.max(i.width,i.height)),c=document.createElement("canvas");c.width=Math.round(i.width*s);c.height=Math.round(i.height*s);c.getContext("2d").drawImage(i,0,0,c.width,c.height);c.toBlob(b=>res(b||f),"image/jpeg",.82);};i.onerror=()=>res(f);i.src=URL.createObjectURL(f);});}
$("ai").onchange=()=>{
  const files=Array.from($("ai").files||[]);
  let msg="";
  for(const f of files){
    if(adminImages.length>=MAX_IMAGES){
      msg="সর্বোচ্চ ৫টি ছবি রাখা যাবে।";
      break;
    }
    if(!f.type||!f.type.startsWith("image/")){
      if(!msg)msg="শুধু ছবি ফাইল বেছে নিন।";
      continue;
    }
    if(f.size>12*1024*1024){
      if(!msg)msg="প্রতিটি ছবি সর্বোচ্চ ১২ MB হতে পারবে।";
      continue;
    }
    adminImages.push({file:f,preview:URL.createObjectURL(f)});
  }
  $("ai").value="";
  renderAdminImages();
  $("aerr").textContent=msg;
};
$("asave").onclick=async()=>{
  const n=$("an").value.trim(),c=$("ac").value.trim(),p=parseInt(en($("ap").value),10);
  if(!n||!c||!(p>0)){$("aerr").textContent="নাম, ধরন ও সঠিক দাম দিন।";return;}
  if(!sb||!adminUser){$("aerr").textContent="অ্যাডমিন লগইন/ডেটাবেস সেটআপ সম্পূর্ণ হয়নি।";return;}
  const unit=$("au").value;
  const step=parseStepValue(inputToQty($("astep").value,unit));
  if(step===null){
    $("aerr").textContent="পরিমাণের ধাপ সঠিক নয়। উদাহরণ: ১০০ (গ্রাম), ০.৫ ইত্যাদি।";
    return;
  }
  let firstQty=null;
  const firstText=$("afirst").value.trim();
  if(firstText){
    const value=parseStepValue(inputToQty(firstText,unit));
    if(value===null||Math.abs(value/step-Math.round(value/step))>1e-9||value>maxQtyFor({s:step})){
      $("aerr").textContent="প্রথমবারের পরিমাণ ধাপের গুণিতক হতে হবে।";
      return;
    }
    firstQty=value;
  }
  if(isMeasureUnit(unit)&&step>=100&&!window.confirm("ক্রেতা প্রতিবার "+formatQtyBn(step,unit)+" করে কিনতে পারবেন। ঠিক আছে?"))return;
  const saveBtn=$("asave");
  saveBtn.disabled=true;
  const totalUploads=adminImages.filter(item=>item.file).length;
  let uploadIndex=0;
  const urls=[];
  try{
    for(const item of adminImages){
      if(!item.file){
        if(item.url)urls.push(item.url);
        continue;
      }
      uploadIndex++;
      $("aerr").textContent="ছবি আপলোড হচ্ছে ("+bnDigits(uploadIndex)+"/"+bnDigits(totalUploads)+")…";
      const blob=await shrink(item.file);
      const path=`${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
      const {error}=await sb.storage.from("product-images").upload(path,blob,{contentType:"image/jpeg",upsert:true});
      if(error)throw error;
      const {data}=sb.storage.from("product-images").getPublicUrl(path);
      urls.push(data.publicUrl);
    }
  }catch(e){
    saveBtn.disabled=false;
    $("aerr").textContent="ছবি আপলোড হয়নি: "+(e&&e.message?e.message:e);
    return;
  }
  const old=P.find(x=>x.id===editing);
  const details=$("adt").value.trim();
  const nameEn=$("anen").value.trim();
  const categoryEn=$("acen").value.trim();
  const descriptionEn=$("adnen").value.trim();
  const detailsEn=$("adten").value.trim();
  const it={name:n,category:c,unit,price:p,step,first_qty:firstQty,description:$("ad2").value.trim(),details:details||null,name_en:nameEn||null,description_en:descriptionEn||null,details_en:detailsEn||null,category_en:categoryEn||null,color:old?old.k:KS[P.length%KS.length],image_url:urls[0]||null,images:urls,out_of_stock:!$("as").checked};
  $("aerr").textContent="সংরক্ষণ হচ্ছে...";
  const result=old?await sb.from("products").update(it).eq("id",old.id):await sb.from("products").insert(it);
  if(result.error){
    saveBtn.disabled=false;
    $("aerr").textContent="সংরক্ষণ হয়নি: "+result.error.message;
    return;
  }
  saveBtn.disabled=false;
  resetForm();await refreshProducts();rebuildCategoryEnMap();grid();aList();$("aerr").textContent="পণ্য অনলাইনে সংরক্ষিত হয়েছে—ক্রেতারা দেখতে পাবেন।";
};
$("apub").textContent="অনলাইন পণ্য তালিকা রিফ্রেশ করুন";
$("apub").onclick=async()=>{await refreshProducts();aList();$("aerr").textContent="সার্ভারের পণ্য তালিকা আপডেট হয়েছে।";};

/* ── অর্ডার ব্যবস্থাপনা (এডমিন → অর্ডারসমূহ) ── */
const ORDER_STATUSES=["Pending","Confirmed","Delivered","Cancelled"];
const STATUS_BN={Pending:"অপেক্ষমাণ",Confirmed:"নিশ্চিত",Delivered:"ডেলিভারি হয়েছে",Cancelled:"বাতিল"};
let orders=[],ordersLoading=false,orderFilter="Pending";
function oMsg(t,ok){const e=$("oerr");e.textContent=t;e.className=ok?"err ok":"err"}
function orderItems(o){
  let v=o.items;
  if(typeof v==="string"){try{v=JSON.parse(v)}catch(e){v=[]}}
  return Array.isArray(v)?v:[];
}
function orderDateTime(value){
  if(!value)return "";
  try{return new Date(value).toLocaleString("bn-BD",{timeZone:"Asia/Dhaka",dateStyle:"medium",timeStyle:"short"})}catch(e){return String(value)}
}
function orderWhen(o){
  if(!o.created_at)return "";
  return orderDateTime(o.created_at);
}
function orderUpdates(o){
  return jsonArray(o&&o.updates);
}
const DIFF_FIELD_BN={
  customer_name:"নাম",
  name:"নাম",
  phone:"ফোন",
  address:"ঠিকানা",
  payment_method:"পেমেন্ট",
  payment:"পেমেন্ট",
  trx_id:"TrxID",
  trx:"TrxID",
  paid_before:"অগ্রিম পেমেন্ট",
  delivery_note:"নির্দেশনা",
  note:"নির্দেশনা"
};
function diffFieldLabel(field){
  return DIFF_FIELD_BN[field]||String(field==null?"":field);
}
function diffFieldValue(value){
  if(value===true)return "হ্যাঁ";
  if(value===false)return "না";
  if(value==null)return "";
  return typeof value==="number"?bnDigits(value):String(value);
}
function orderUpdateHistoryHTML(o){
  const updates=orderUpdates(o);
  if(!updates.length)return "";
  const blocks=updates.map(u=>{
    if(!u||typeof u!=="object")return "";
    const rows=[];
    const added=jsonArray(u.added);
    if(added.length)rows.push('<div style="font-weight:600"><span>যোগ করা পণ্য</span><span></span></div>');
    added.forEach(i=>{
      if(!i||typeof i!=="object")return;
      const qty=formatQtyBn(i.qty,i.unit);
      const amount=bnDigits(Math.round((Number(i.price)||0)*(Number(i.qty)||0)));
      rows.push(`<div><span>${esc(i.name||"")} × ${esc(qty)}</span><span>${esc(amount)} টাকা</span></div>`);
    });
    if(u.note)rows.push(`<div><span>নির্দেশনা: ${esc(u.note)}</span></div>`);
    if(u.trx)rows.push(`<div><span>নতুন TrxID: ${esc(u.trx)}</span></div>`);
    jsonArray(u.diffs).forEach(d=>{
      if(!d||typeof d!=="object")return;
      rows.push(`<div><span>⚠️ ${esc(diffFieldLabel(d.field))}: ${esc(diffFieldValue(d.value))}</span></div>`);
    });
    const title="আপডেট "+bnDigits(Number(u.n)||0);
    return `<div class="sum"><div><strong>${esc(title)}</strong><span class="meta">${esc(orderDateTime(u.at))}</span></div>${rows.join("")}</div>`;
  }).filter(Boolean).join("");
  return blocks?`<div class="ohistory"><h4>আপডেট ইতিহাস</h4>${blocks}</div>`:"";
}
function orderUpdatesSummary(o){
  return orderUpdates(o).map(u=>{
    if(!u||typeof u!=="object")return "";
    const parts=[];
    const added=jsonArray(u.added).map(i=>i&&typeof i==="object"?`${i.name||""} × ${formatQtyBn(i.qty,i.unit)}`:"").filter(Boolean);
    if(added.length)parts.push("যোগ: "+added.join(", "));
    if(u.note)parts.push("নির্দেশনা: "+u.note);
    if(u.trx)parts.push("TrxID: "+u.trx);
    jsonArray(u.diffs).forEach(d=>{
      if(!d||typeof d!=="object")return;
      parts.push(`⚠️ ${diffFieldLabel(d.field)}: ${diffFieldValue(d.value)}`);
    });
    return `[আপডেট ${bnDigits(Number(u.n)||0)}] ${parts.join(" | ")}`;
  }).filter(Boolean).join(" ; ");
}
function orderStatusOf(o){
  const status=o?o.status:"";
  return ORDER_STATUSES.includes(status)?status:"Pending";
}
function visibleOrders(){
  if(orderFilter==="all")return orders;
  return orders.filter(o=>orderStatusOf(o)===orderFilter);
}
function pendingOrderCount(){
  return orders.filter(o=>orderStatusOf(o)==="Pending").length;
}
function ordersSelectFocused(){
  const active=document.activeElement;
  return !!(active&&active.tagName==="SELECT"&&active.closest&&active.closest("#olist"));
}
function renderOrderFilters(){
  const box=$("ofilters");
  if(!box)return;
  const chips=[`<button type="button" class="chip${orderFilter==="all"?" selected":""}" data-f="all">সব (${bnDigits(orders.length)})</button>`];
  ORDER_STATUSES.forEach(status=>{
    const count=orders.filter(o=>orderStatusOf(o)===status).length;
    chips.push(`<button type="button" class="chip${orderFilter===status?" selected":""}" data-f="${status}">${esc(STATUS_BN[status])} (${bnDigits(count)})</button>`);
  });
  box.innerHTML=chips.join("");
}
function updateOrdersTabLabel(){
  const pending=pendingOrderCount();
  $("tabOrders").textContent="অর্ডারসমূহ"+(pending?" ("+bnDigits(pending)+")":"");
}
async function loadOrders(options){
  const silent=!!(options&&options.silent);
  if(!sb||!adminUser){oMsg("আগে অ্যাডমিন লগইন করুন।",false);return}
  if(ordersLoading)return;
  ordersLoading=true;
  if(!silent)oMsg("অর্ডার লোড হচ্ছে...",true);
  try{
    const {data,error}=await sb.from("orders").select("*").order("last_activity_at",{ascending:false}).limit(200);
    if(error)throw error;
    orders=data||[];
    oMsg("",true);
  }catch(e){
    console.error("orders load failed:",e);
    oMsg("অর্ডার লোড হয়নি: "+(e.message||e),false);
  }finally{
    ordersLoading=false;
    renderOrderFilters();
    updateOrdersTabLabel();
    /* নীরব রিফ্রেশে খোলা status ড্রপডাউন থাকলে তালিকা রিরেন্ডার করা হয় না */
    if(!silent||!ordersSelectFocused())oList();
  }
}
function oList(){
  const list=visibleOrders();
  $("olist").innerHTML=list.length?list.map(o=>{
    const its=orderItems(o);
    const tel=normalizePhone(o.phone||"");
    const status=orderStatusOf(o);
    const updateCount=Number(o.update_count)||0;
    const updatePill=updateCount>0?`<span class="rv-pill pending">${esc("আপডেট ×"+bnDigits(updateCount))}</span>`:"";
    const rows=its.map(i=>`<div><span>${esc(i.name)} × ${esc(formatQtyBn(i.qty,i.unit))}</span><span>${bnDigits(Math.round(Number(i.price)*Number(i.qty)))} টাকা</span></div>`).join("");
    return `<article class="ocard">
      <div class="ohead"><span class="code">${esc(o.order_code||"—")}</span><span class="meta">${esc(orderWhen(o))}${updatePill}</span></div>
      <div class="meta"><strong>${esc(o.customer_name||"")}</strong> • <a href="tel:${esc(tel)}" style="color:inherit">${esc(o.phone||"")}</a>${o.customer_email?"<br>"+esc(o.customer_email):""}<br>${esc(o.address||"")}</div>
      ${rows?`<div class="oitems">${rows}</div>`:""}
      <div class="oitems">
        <div><span>পণ্যের মোট</span><span>${bnDigits(Number(o.subtotal)||0)} টাকা</span></div>
        <div><span>ডেলিভারি চার্জ</span><span>${Number(o.delivery_fee)?"৳ "+bnDigits(Number(o.delivery_fee)):"বিনামূল্যে"}</span></div>
        ${Number(o.cashback)?`<div><span>ক্যাশব্যাক</span><span>${bnDigits(Number(o.cashback))} টাকা</span></div>`:""}
        <div style="font-weight:700"><span>সর্বমোট</span><span>${bnDigits(Number(o.total)||0)} টাকা</span></div>
      </div>
      <div class="meta" style="margin-top:8px">পেমেন্ট: ${esc(o.payment_method||"")}${o.trx_id?" • TrxID: "+esc(o.trx_id):""}${o.delivery_note?"<br>নির্দেশনা: "+esc(o.delivery_note):""}</div>
      <div class="ostatus"><label>স্ট্যাটাস</label>
        <select data-o="${esc(o.id)}">${ORDER_STATUSES.map(s=>`<option value="${s}"${status===s?" selected":""}>${esc(STATUS_BN[s])}</option>`).join("")}</select>
        <span class="ays"></span>
      </div>
      ${orderUpdateHistoryHTML(o)}
    </article>`;
  }).join(""):'<p class="empty">এই তালিকায় কোনো অর্ডার নেই।</p>';
}
$("ofilters").addEventListener("click",event=>{
  const chip=event.target.closest(".chip");
  if(!chip||!chip.dataset.f)return;
  orderFilter=chip.dataset.f;
  renderOrderFilters();
  oList();
});
$("olist").addEventListener("change",async e=>{
  const sel=e.target.closest("select[data-o]");
  if(!sel)return;
  const id=sel.dataset.o,status=sel.value,tag=sel.parentNode.querySelector(".ays");
  sel.disabled=true;
  if(tag)tag.textContent="সংরক্ষণ হচ্ছে...";
  const {error}=await sb.from("orders").update({status}).eq("id",id);
  sel.disabled=false;
  if(error){
    if(tag)tag.textContent="সংরক্ষণ হয়নি";
    console.error("status update failed:",error);
    return;
  }
  const o=orders.find(x=>String(x.id)===String(id));
  if(o)o.status=status;
  renderOrderFilters();
  updateOrdersTabLabel();
  /* বর্তমান ফিল্টারে আর না মিললে কার্ডটি তালিকা থেকে সরে যায় */
  if(orderFilter!=="all"&&orderFilter!==status){
    oList();
    return;
  }
  if(tag){
    tag.textContent="✓ সংরক্ষিত";
    setTimeout(()=>{if(tag)tag.textContent=""},1800);
  }
});
function csvCell(v){const s=v==null?"":String(v);return '"'+s.replace(/"/g,'""')+'"'}
function exportOrdersCsv(){
  if(!orders.length){oMsg("এক্সপোর্ট করার মতো অর্ডার নেই।",false);return}
  const head=["Order Code","Created At","Customer","Phone","Email","Address","Items","Subtotal","Delivery Fee","Cashback","Total","Payment","TrxID","Note","Status","Updates","Update notes"];
  const rows=[head.map(csvCell).join(",")];
  orders.forEach(o=>{
    const its=orderItems(o).map(i=>`${i.name} x ${formatQtyBn(i.qty,i.unit)} = ${Math.round(Number(i.price)*Number(i.qty))}`).join(" | ");
    let when="";
    try{when=o.created_at?new Date(o.created_at).toLocaleString("en-GB",{timeZone:"Asia/Dhaka"}):""}catch(e){when=o.created_at||""}
    rows.push([o.order_code,when,o.customer_name,o.phone,o.customer_email,o.address,its,o.subtotal,o.delivery_fee,o.cashback,o.total,o.payment_method,o.trx_id,o.delivery_note,o.status,Number(o.update_count)||0,orderUpdatesSummary(o)].map(csvCell).join(","));
  });
  const blob=new Blob(["\ufeff"+rows.join("\r\n")],{type:"text/csv;charset=utf-8"});
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="monohari-orders-"+new Date().toISOString().slice(0,10)+".csv";
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  oMsg(bnDigits(orders.length)+"টি অর্ডার CSV ফাইলে এক্সপোর্ট হয়েছে।",true);
}
/* ── রিভিউ ব্যবস্থাপনা (এডমিন → রিভিউ) ── */
let adminReviews=[];
let adminReviewsLoading=false;
let adminReviewFilter="pending";
let adminReviewPendingCount=0;
function rMsg(text,ok){
  const box=$("rerr");
  if(!box)return;
  box.textContent=text;
  box.className=ok?"err ok":"err";
}
function adminReviewStatus(review){
  const status=review?review.status:"";
  if(status==="approved"||status==="rejected")return status;
  return "pending";
}
function adminReviewProductName(productId){
  const product=P.find(item=>String(item.id)===String(productId));
  if(product&&product.n)return product.n;
  return "পণ্য #"+(productId==null||productId===""?"—":productId);
}
function invalidateReviewCache(productId){
  if(typeof reviewsCache==="undefined"||!reviewsCache)return;
  reviewsCache.delete(Number(productId));
}
function recountAdminReviews(){
  adminReviewPendingCount=adminReviews.filter(review=>adminReviewStatus(review)==="pending").length;
  updateReviewsTabLabel();
}
function renderReviewFilters(){
  const box=$("rfilters");
  if(!box)return;
  const counts={pending:0,approved:0,rejected:0};
  adminReviews.forEach(review=>{
    counts[adminReviewStatus(review)]++;
  });
  const items=[
    ["pending","অপেক্ষমাণ",counts.pending],
    ["approved","প্রকাশিত",counts.approved],
    ["rejected","বাতিল",counts.rejected],
    ["all","সব",adminReviews.length]
  ];
  box.innerHTML=items.map(item=>`<button type="button" class="chip${adminReviewFilter===item[0]?" selected":""}" data-f="${item[0]}">${esc(item[1])} (${bnDigits(item[2])})</button>`).join("");
}
function updateReviewsTabLabel(){
  const tab=$("tabReviews");
  if(!tab)return;
  tab.textContent="রিভিউ"+(adminReviewPendingCount?" ("+bnDigits(adminReviewPendingCount)+")":"");
}
function adminReviewCardHTML(review){
  const id=review&&review.id!=null?review.id:"";
  const productId=review?review.product_id:null;
  const status=adminReviewStatus(review);
  const name=reviewFirstName(review&&review.author_name);
  const verified=review&&review.verified?'<span class="rv-verified">যাচাইকৃত ক্রেতা</span>':"";
  const when=reviewDate(review&&review.created_at);
  const rawComment=review&&review.comment!=null?String(review.comment):"";
  const comment=rawComment.trim();
  const body=comment?`<p class="rv-comment">${esc(comment).replace(/\r\n?/g,"\n").replace(/\n/g,"<br>")}</p>`:"";
  const productName=adminReviewProductName(productId);
  return `<article class="rvc" data-review-id="${esc(id)}">
    <div class="rvc-head"><strong class="rvc-product">${esc(productName)}</strong>${reviewStatusHTML(status)}</div>
    <div class="rv-item-head"><strong>${esc(name)}</strong>${verified}${when?`<span class="rv-date">${esc(when)}</span>`:""}</div>
    <div class="rv-item-stars">${reviewStarsHTML(review&&review.rating)}</div>
    ${body}
    <div class="rvc-actions">
      <button type="button" class="ib" data-rv-approve="${esc(id)}"${status==="approved"?" hidden":""}>প্রকাশ করুন</button>
      <button type="button" class="ib" data-rv-reject="${esc(id)}"${status==="rejected"?" hidden":""}>বাতিল করুন</button>
      <button type="button" class="ib rvc-delete" data-rv-delete="${esc(id)}">মুছুন</button>
    </div>
  </article>`;
}
function rList(){
  const box=$("rlist");
  if(!box)return;
  const rows=adminReviewFilter==="all"?adminReviews:adminReviews.filter(review=>adminReviewStatus(review)===adminReviewFilter);
  box.innerHTML=rows.length?rows.map(adminReviewCardHTML).join(""):'<p class="empty">এই তালিকায় কোনো রিভিউ নেই।</p>';
}
async function loadAdminReviews(){
  if(!sb||!adminUser){
    rMsg("আগে অ্যাডমিন লগইন করুন।",false);
    return;
  }
  if(adminReviewsLoading)return;
  adminReviewsLoading=true;
  rMsg("লোড হচ্ছে...",true);
  const box=$("rlist");
  if(box)box.innerHTML='<p class="empty">লোড হচ্ছে...</p>';
  try{
    const {data,error}=await sb.from("product_reviews").select("*").order("created_at",{ascending:false}).limit(200);
    if(error)throw error;
    adminReviews=Array.isArray(data)?data:[];
    adminReviewPendingCount=adminReviews.filter(review=>adminReviewStatus(review)==="pending").length;
    rMsg("",true);
  }catch(e){
    console.error("reviews load failed:",e);
    rMsg("রিভিউ লোড হয়নি: "+(e&&e.message?e.message:e),false);
  }finally{
    adminReviewsLoading=false;
    renderReviewFilters();
    updateReviewsTabLabel();
    rList();
  }
}
async function loadPendingReviewCount(){
  if(!sb||!adminUser)return;
  try{
    const {count,error}=await sb.from("product_reviews").select("*",{count:"exact",head:true}).eq("status","pending");
    if(error)throw error;
    const value=Number(count);
    if(Number.isFinite(value)){
      adminReviewPendingCount=value;
      updateReviewsTabLabel();
    }
  }catch(e){
    console.error("reviews pending count failed:",e);
  }
}
async function adminReviewSetStatus(id,status,button){
  if(!sb||!adminUser)return;
  const review=adminReviews.find(item=>String(item.id)===String(id));
  if(!review)return;
  if(button)button.disabled=true;
  let error=null;
  try{
    const result=await sb.from("product_reviews").update({status}).eq("id",id);
    error=result.error||null;
  }catch(e){
    error=e;
  }
  if(error){
    console.error("review status update failed:",error);
    if(button)button.disabled=false;
    rMsg("রিভিউ আপডেট করা যায়নি: "+(error&&error.message?error.message:error),false);
    return;
  }
  review.status=status;
  invalidateReviewCache(review.product_id);
  recountAdminReviews();
  rMsg("",true);
  renderReviewFilters();
  rList();
}
function handleAdminReviewDelete(button){
  if(button.dataset.confirm!=="1"){
    button.dataset.confirm="1";
    button.textContent="নিশ্চিত? মুছুন";
    return;
  }
  adminReviewDelete(button.dataset.rvDelete,button);
}
async function adminReviewDelete(id,button){
  if(!sb||!adminUser)return;
  const review=adminReviews.find(item=>String(item.id)===String(id));
  if(button)button.disabled=true;
  let error=null;
  try{
    const result=await sb.from("product_reviews").delete().eq("id",id);
    error=result.error||null;
  }catch(e){
    error=e;
  }
  if(error){
    console.error("review delete failed:",error);
    if(button){
      button.disabled=false;
      button.dataset.confirm="";
      button.textContent="মুছুন";
    }
    rMsg("রিভিউ মোছা যায়নি: "+(error&&error.message?error.message:error),false);
    return;
  }
  adminReviews=adminReviews.filter(item=>String(item.id)!==String(id));
  if(review)invalidateReviewCache(review.product_id);
  recountAdminReviews();
  rMsg("",true);
  renderReviewFilters();
  rList();
}
$("rfilters").addEventListener("click",event=>{
  const chip=event.target.closest(".chip");
  if(!chip||!chip.dataset.f)return;
  adminReviewFilter=chip.dataset.f;
  renderReviewFilters();
  rList();
});
$("rlist").addEventListener("click",event=>{
  const approve=event.target.closest("[data-rv-approve]");
  if(approve){
    adminReviewSetStatus(approve.dataset.rvApprove,"approved",approve);
    return;
  }
  const reject=event.target.closest("[data-rv-reject]");
  if(reject){
    adminReviewSetStatus(reject.dataset.rvReject,"rejected",reject);
    return;
  }
  const remove=event.target.closest("[data-rv-delete]");
  if(remove)handleAdminReviewDelete(remove);
});
$("rrefresh").onclick=()=>loadAdminReviews();
function admTab(which){
  const prod=which!=="orders"&&which!=="reviews";
  const ordersTab=which==="orders";
  const reviewsTab=which==="reviews";
  $("tabProducts").setAttribute("aria-selected",String(prod));
  $("tabOrders").setAttribute("aria-selected",String(ordersTab));
  $("tabReviews").setAttribute("aria-selected",String(reviewsTab));
  $("admProducts").hidden=!prod;
  $("admOrders").hidden=!ordersTab;
  $("admReviews").hidden=!reviewsTab;
  if(ordersTab){
    renderOrderFilters();
    oList();
    loadOrders();
  }
  if(reviewsTab){
    renderReviewFilters();
    rList();
    loadAdminReviews();
  }
}
$("tabProducts").onclick=()=>admTab("products");
$("tabOrders").onclick=()=>admTab("orders");
$("tabReviews").onclick=()=>admTab("reviews");
$("orefresh").onclick=()=>loadOrders();
$("ocsv").onclick=exportOrdersCsv;
/* প্রতি ৬০ সেকেন্ডে নীরব রিফ্রেশ—শুধু অ্যাডমিন অর্ডার তালিকা সক্রিয় থাকলে */
setInterval(()=>{
  if(document.visibilityState!=="visible")return;
  if(!$("adm").classList.contains("on"))return;
  if($("admOrders").hidden)return;
  if(ordersLoading)return;
  if(ordersSelectFocused())return;
  loadOrders({silent:true});
},60000);
function openAdm(){
  if(!adminUser){
    loginAdmin();
    return;
  }
  closeAcct(false);
  close_();
  closeMenu();
  aList();
  if(!$("admOrders").hidden)loadOrders();
  if($("tabReviews")&&$("tabReviews").getAttribute("aria-selected")==="true")loadAdminReviews();
  loadPendingReviewCount();
  $("ov").classList.add("on");
  $("adm").classList.add("on");
  $("adm").setAttribute("aria-hidden","false");
}
function closeAdm(){$("adm").classList.remove("on");$("adm").setAttribute("aria-hidden","true");if(!$("sheet").classList.contains("on")&&!$("acctDrawer").classList.contains("open"))$("ov").classList.remove("on")}
$("madm").onclick=loginAdmin;$("ax").onclick=closeAdm;
$("ov").addEventListener("click",()=>{closeSheet();closeAdm();closeAcct()});
document.addEventListener("keydown",e=>{if(e.key==="Escape"){closeSheet();closeAdm();closeMenu();close_();closeAcct()}});


/* ── হিরো সার্চ ───────────────────────────────────────────────
   #heroSearchForm / #heroSearch / #heroChips / #resultsBar | index.html
   #heroSearch-এ টাইপ করলে সাথে সাথে গ্রিড ফিল্টার হয়; টাইপ করার সময় স্ক্রল হয় না। */
function renderHeroChips(){
  const container=$("heroChips");
  if(!container)return;
  const counts=new Map();
  P.forEach(x=>{
    counts.set(x.c,(counts.get(x.c)||0)+1);
  });
  const top=[...counts.entries()]
    .sort((a,b)=>b[1]-a[1])
    .slice(0,6);
  container.innerHTML=top.map(([key])=>{
    const sample=P.find(x=>x.c===key);
    const label=sample?pCat(sample):key;
    return `<button class="hero-chip" type="button" data-q="${esc(label)}">${esc(label)}</button>`;
  }).join("");
}
function updateResultsBar(){
  const bar=$("resultsBar");
  const text=$("resultsText");
  if(!bar||!text)return;
  const term=q.trim();
  if(!term){
    bar.hidden=true;
    text.textContent="";
    return;
  }
  const count=visibleProducts().length;
  text.textContent=t("resultsText",{term,count:bn(count)});
  bar.hidden=false;
}
function bindHeroSearch(){
  const form=$("heroSearchForm");
  const input=$("heroSearch");
  const chips=$("heroChips");
  if(!form||!input)return;
  input.addEventListener("input",()=>{
    q=input.value.trim();
    grid();
    updateResultsBar();
  });
  form.addEventListener("submit",event=>{
    event.preventDefault();
    q=input.value.trim();
    grid();
    updateResultsBar();
    $("menu").scrollIntoView({behavior:"smooth",block:"start"});
  });
  /* চিপের ক্লিক একবারই বাঁধা—চিপগুলো পরে রেন্ডার হলেও কাজ করে */
  if(chips){
    chips.addEventListener("click",event=>{
      const chip=event.target.closest(".hero-chip");
      if(!chip)return;
      const term=chip.dataset.q||"";
      input.value=term;
      q=term;
      grid();
      updateResultsBar();
      $("menu").scrollIntoView({behavior:"smooth",block:"start"});
    });
  }
  const clear=$("resultsClear");
  if(clear){
    clear.addEventListener("click",()=>{
      input.value="";
      q="";
      grid();
      updateResultsBar();
    });
  }
}

/* ── LIVE STATUS BAR ──────────────────────────────────────────
   #statusBar / #statusText / .status-dot | index.html
   সময় সবসময় বাংলাদেশ (Asia/Dhaka); ডিভাইসের টাইমজোন ব্যবহার হয় না। */
const STATUS_OPEN_MESSAGES=["statusOpen0","statusOpen1","statusOpen2"];
const STATUS_LATE_MESSAGE="statusLate";
const STATUS_CLOSED_MESSAGE="statusClosed";
let statusRefreshTimer=null;
let statusRotateTimer=null;
let statusFadeTimer=null;
let statusMessageIndex=0;

function getBangladeshHour(){
  const formatter=new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Dhaka",hour:"2-digit",hourCycle:"h23"});
  return Number(formatter.format(new Date()));
}

function stopStatusTimers(){
  clearInterval(statusRefreshTimer);
  clearInterval(statusRotateTimer);
  clearTimeout(statusFadeTimer);
  statusRefreshTimer=null;
  statusRotateTimer=null;
  statusFadeTimer=null;
}

function rotateStatusMessage(){
  const text=$("statusText");
  if(!text)return;
  statusMessageIndex=(statusMessageIndex+1)%STATUS_OPEN_MESSAGES.length;
  text.classList.add("fade");
  statusFadeTimer=setTimeout(()=>{
    text.textContent=t(STATUS_OPEN_MESSAGES[statusMessageIndex]);
    text.classList.remove("fade");
  },220);
}

function renderStatusBar(){
  const bar=$("statusBar");
  const dot=bar?bar.querySelector(".status-dot"):null;
  const text=$("statusText");
  if(!bar||!dot||!text)return;
  stopStatusTimers();
  const hour=getBangladeshHour();
  const reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  dot.className="status-dot";
  text.classList.remove("fade");
  if(hour>=8&&hour<=20){
    bar.dataset.state="open";
    dot.classList.add("is-open");
    statusMessageIndex=0;
    text.textContent=t(STATUS_OPEN_MESSAGES[0]);
    if(!reducedMotion){
      statusRotateTimer=setInterval(rotateStatusMessage,4000);
    }
  }else if(hour===21){
    bar.dataset.state="late";
    dot.classList.add("is-warn");
    text.textContent=t(STATUS_LATE_MESSAGE);
  }else{
    bar.dataset.state="closed";
    text.textContent=t(STATUS_CLOSED_MESSAGE);
  }
  statusRefreshTimer=setInterval(renderStatusBar,60000);
}

/* ===== PRODUCT DETAILS ===== */
/* #productView / #backBtn | index.html; হ্যাশ রুট #product-ID */
let relatedForView=[];
let pendingProductId=null;
let viewingProductId=null;
let productNavFromSite=false;
let homeScrollY=0;
let homeTitle=homeDocumentTitle();

const RELATED_MAX=10;
const RELATED_AUTOPLAY_MS=2500;

/* সম্পর্কিত পণ্য: আগে একই ধরন (স্টকে থাকা আগে), তারপর এলোমেলো অন্য স্টকে থাকা পণ্য—সর্বোচ্চ ১০টি */
function relatedProducts(product){
  const sameCat=P.filter(x=>x.id!==product.id&&x.c===product.c);
  const sameSorted=sameCat.filter(x=>!x.o).concat(sameCat.filter(x=>x.o));
  const picked=sameSorted.slice(0,RELATED_MAX);
  if(picked.length<RELATED_MAX){
    const used=new Set(picked.map(x=>x.id));
    used.add(product.id);
    const others=P.filter(x=>!used.has(x.id)&&!x.o);
    for(let i=others.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      const tmp=others[i];
      others[i]=others[j];
      others[j]=tmp;
    }
    for(const x of others){
      if(picked.length>=RELATED_MAX)break;
      picked.push(x);
    }
  }
  return picked;
}

/* ডেলিভারি সারিটি আগে থেকে থাকা fee constants থেকেই তৈরি হয় */
function deliveryInfoText(){
  return t("deliveryInfo",{
    discountMin:bn(DISCOUNT_AT),
    discountMax:bn(FREE_DELIVERY_AT-1),
    base:money(BASE_DELIVERY),
    discounted:money(DISCOUNT_DELIVERY),
    freeMin:bn(FREE_DELIVERY_AT)
  });
}

function productGalleryHTML(product){
  const name=pName(product);
  const imgs=Array.isArray(product.im)?product.im.filter(Boolean):[];
  const count=imgs.length;
  if(!count){
    return `<div class="pv-gallery"><div class="pv-stage"><div class="pv-slides" id="pvSlides"><div class="pv-slide pv-placeholder swatch" style="background:${esc(product.k)}">${esc((name||"")[0]||"")}</div></div></div></div>`;
  }
  const slides=imgs.map((url,i)=>{
    const alt=count>1?t("galleryAlt",{name,n:bn(i+1)}):name;
    return `<div class="pv-slide" data-slide="${i}"><img src="${esc(url)}" alt="${esc(alt)}"${i===0?"":' loading="lazy"'}></div>`;
  }).join("");
  const arrows=count>1?`<button type="button" class="pv-arrow pv-prev" data-slide-nav="-1" aria-label="${esc(t("galleryPrev"))}">‹</button><button type="button" class="pv-arrow pv-next" data-slide-nav="1" aria-label="${esc(t("galleryNext"))}">›</button>`:"";
  const thumbs=count>1?`<div class="pv-thumbs">${imgs.map((url,i)=>`<button type="button" class="pv-thumb${i===0?" active":""}" data-goto="${i}" aria-label="${esc(t("galleryViewAria",{n:bn(i+1)}))}"><img src="${esc(url)}" alt="" loading="lazy"></button>`).join("")}</div>`:"";
  const dots=count>1?`<div class="pv-dots">${imgs.map((url,i)=>`<button type="button" class="pv-dot${i===0?" active":""}" data-goto="${i}" aria-label="${esc(t("galleryViewAria",{n:bn(i+1)}))}"><span></span></button>`).join("")}</div>`:"";
  return `<div class="pv-gallery"><div class="pv-stage"><div class="pv-slides" id="pvSlides">${slides}</div>${arrows}</div>${thumbs}${dots}</div>`;
}

function productInfoHTML(product){
  const name=pName(product);
  const out=!!product.o;
  const stock=out?`<span class="pv-stock off">${esc(t("outOfStock"))}</span>`:`<span class="pv-stock ok">${esc(t("inStock"))}</span>`;
  const phoneLink=document.querySelector('a[href^="tel:"]');
  const waLink=document.querySelector('a[href*="wa.me/"]');
  const phone=phoneLink?(phoneLink.getAttribute("href")||"").replace(/^tel:/,""):"";
  const waMatch=waLink?/wa\.me\/(\d+)/.exec(waLink.getAttribute("href")||""):null;
  const wa=waMatch?waMatch[1]:"";
  const waText=encodeURIComponent(t("waAskText",{name}));
  return `<div class="pv-info">
    <span class="pv-chip">${esc(pCat(product))}</span>
    <h1 class="pv-title" tabindex="-1">${esc(name)}</h1>
    <a class="pv-rating-link" id="pvRatingLink" href="#pvReviews" data-review-scroll="1" hidden></a>
    <div class="pv-price">${money(product.p)}<small> / ${esc(unitLabel(product.u))}</small></div>
    <div>${stock}</div>
    <div class="pv-buy" data-id="${esc(product.id)}">
      <div class="incart" data-incart>${cardInCartHTML(product)}</div>
      <div class="ctl" data-ctl>${cardControlHTML(product)}</div>
    </div>
    <div class="pv-actions">
      <button type="button" class="pv-buynow" data-buy-now="${esc(product.id)}"${out?" disabled":""}>${esc(t("buyNow"))}</button>
      <div class="pv-contact">
        <a class="pv-outline" href="tel:${esc(phone)}">${esc(t("callOrder"))}</a>
        <a class="pv-outline" href="https://wa.me/${esc(wa)}?text=${esc(waText)}" target="_blank" rel="noopener">${esc(t("waAsk"))}</a>
      </div>
    </div>
  </div>`;
}

function productDetailsHTML(product){
  const description=pDesc(product);
  const lead=description?`<p class="pv-lead">${esc(description)}</p>`:"";
  const lines=String(pDetails(product)||"").replace(/\r\n?/g,"\n").split("\n").map(line=>line.trim()).filter(Boolean);
  const body=lines.length?`<div class="pv-desc">${lines.map(line=>`<p>${esc(line)}</p>`).join("")}</div>`:"";
  const minQty=formatQty(normalizeStep(product.s),product.u);
  return `<section class="pv-card pv-details">
    <h2>${esc(t("detailsHeading"))}</h2>
    ${lead}${body}
    <table class="pv-table"><tbody>
      <tr><th>${esc(t("infoCategory"))}</th><td>${esc(pCat(product))}</td></tr>
      <tr><th>${esc(t("infoUnit"))}</th><td>${esc(unitLabel(product.u))}</td></tr>
      <tr><th>${esc(t("infoMinQty"))}</th><td>${esc(minQty)}</td></tr>
      <tr><th>${esc(t("infoDelivery"))}</th><td>${esc(deliveryInfoText())}</td></tr>
      <tr><th>${esc(t("infoPayment"))}</th><td>${esc(t("infoPaymentValue"))}</td></tr>
    </tbody></table>
  </section>`;
}

function relatedSectionHTML(){
  if(!relatedForView.length)return "";
  return `<section class="pv-card pv-related">
    <h2>${esc(t("relatedTitle"))}</h2>
    <div class="rel-wrap">
      <button type="button" class="rel-nav prev" aria-label="${esc(t("relatedPrev"))}">‹</button>
      <div class="rel-row">${relatedForView.map(productCardHTML).join("")}</div>
      <button type="button" class="rel-nav next" aria-label="${esc(t("relatedNext"))}">›</button>
    </div>
  </section>`;
}

function productViewHTML(product){
  return `<div class="wrap">
    <section class="pv-card pv-top">${productGalleryHTML(product)}${productInfoHTML(product)}</section>
    ${productDetailsHTML(product)}
    ${reviewsSectionHTML(product)}
    ${relatedSectionHTML()}
  </div>`;
}
/* ===== RELATED CAROUSEL ===== */
let relatedAutoplayTimer=null;
let relatedCarouselCleanup=null;

function relatedReducedMotion(){
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function stopRelatedCarousel(){
  if(relatedAutoplayTimer!==null){
    clearInterval(relatedAutoplayTimer);
    relatedAutoplayTimer=null;
  }
  if(relatedCarouselCleanup){
    relatedCarouselCleanup();
    relatedCarouselCleanup=null;
  }
}

function initRelatedCarousel(wrap){
  if(!wrap)return;
  stopRelatedCarousel();
  const row=wrap.querySelector(".rel-row");
  const prev=wrap.querySelector(".rel-nav.prev");
  const next=wrap.querySelector(".rel-nav.next");
  if(!row||!prev||!next)return;
  const desktopQuery=window.matchMedia("(hover:hover) and (pointer:fine)");
  const reducedQuery=window.matchMedia("(prefers-reduced-motion: reduce)");
  let drag=null;
  let swallowClick=false;
  let swallowTimer=null;
  let frame=null;
  let hovered=false;
  const cleanups=[];

  function on(target,type,handler,options){
    target.addEventListener(type,handler,options);
    cleanups.push(()=>target.removeEventListener(type,handler,options));
  }

  function behavior(){
    return reducedQuery.matches?"auto":"smooth";
  }

  function overflow(){
    return row.scrollWidth>row.clientWidth+1;
  }

  function atStart(){
    return row.scrollLeft<=1;
  }

  function atEnd(){
    return row.scrollLeft+row.clientWidth>=row.scrollWidth-1;
  }

  function updateArrows(){
    const canScroll=overflow();
    prev.hidden=!canScroll;
    next.hidden=!canScroll;
    const start=!canScroll||atStart();
    const end=!canScroll||atEnd();
    prev.setAttribute("aria-disabled",String(start));
    next.setAttribute("aria-disabled",String(end));
    prev.classList.toggle("is-disabled",start);
    next.classList.toggle("is-disabled",end);
  }

  function scheduleArrows(){
    if(frame!==null)return;
    if(typeof window.requestAnimationFrame!=="function"){
      updateArrows();
      return;
    }
    frame=window.requestAnimationFrame(()=>{
      frame=null;
      updateArrows();
    });
  }

  function scrollByCards(direction){
    const amount=Math.max(1,row.clientWidth*0.8)*direction;
    if(typeof row.scrollBy==="function"){
      row.scrollBy({left:amount,behavior:behavior()});
      return;
    }
    row.scrollLeft+=amount;
  }

  function onPrev(){
    if(!overflow()||atStart())return;
    scrollByCards(-1);
  }

  function onNext(){
    if(!overflow()||atEnd())return;
    scrollByCards(1);
  }

  function onPointerDown(event){
    swallowClick=false;
    if(!desktopQuery.matches)return;
    if(event.pointerType!=="mouse"||event.button!==0)return;
    if(event.target.closest("button,input,textarea,select"))return;
    if(!overflow())return;
    drag={id:event.pointerId,startX:event.clientX,startScroll:row.scrollLeft,moved:false};
    row.classList.add("dragging");
    if(typeof row.setPointerCapture==="function"){
      try{
        row.setPointerCapture(event.pointerId);
      }catch(e){}
    }
  }

  function onPointerMove(event){
    if(!drag||event.pointerId!==drag.id)return;
    const dx=event.clientX-drag.startX;
    if(Math.abs(dx)>5)drag.moved=true;
    row.scrollLeft=drag.startScroll-dx;
    event.preventDefault();
  }

  function endDrag(event){
    if(!drag)return;
    if(event&&event.pointerId!==undefined&&event.pointerId!==drag.id)return;
    const moved=drag.moved;
    drag=null;
    row.classList.remove("dragging");
    if(!moved)return;
    swallowClick=true;
    clearTimeout(swallowTimer);
    swallowTimer=setTimeout(()=>{
      swallowClick=false;
    },500);
  }

  function onRowClick(event){
    if(!swallowClick)return;
    swallowClick=false;
    event.preventDefault();
    event.stopPropagation();
  }

  function autoplayAllowed(){
    return desktopQuery.matches&&!reducedQuery.matches&&overflow();
  }

  function autoplayStep(){
    if(document.visibilityState!=="visible")return;
    if(!autoplayAllowed())return;
    if(drag||row.classList.contains("dragging"))return;
    if(hovered)return;
    if(wrap.contains(document.activeElement))return;
    if(atEnd()){
      if(typeof row.scrollTo==="function"){
        row.scrollTo({left:0,behavior:behavior()});
      }else{
        row.scrollLeft=0;
      }
      return;
    }
    const card=row.querySelector(".item");
    const styles=getComputedStyle(row);
    const gap=parseFloat(styles.columnGap||styles.gap)||12;
    const width=card?card.getBoundingClientRect().width:0;
    const step=(width||170)+gap;
    if(typeof row.scrollBy==="function"){
      row.scrollBy({left:step,behavior:behavior()});
      return;
    }
    row.scrollLeft+=step;
  }

  function startAutoplay(){
    if(relatedAutoplayTimer!==null||!autoplayAllowed())return;
    relatedAutoplayTimer=setInterval(autoplayStep,RELATED_AUTOPLAY_MS);
  }

  function stopAutoplay(){
    if(relatedAutoplayTimer===null)return;
    clearInterval(relatedAutoplayTimer);
    relatedAutoplayTimer=null;
  }

  function onVisibility(){
    if(document.visibilityState==="visible")startAutoplay();
    else stopAutoplay();
  }

  function onResize(){
    updateArrows();
    startAutoplay();
  }

  on(prev,"click",onPrev);
  on(next,"click",onNext);
  on(row,"scroll",scheduleArrows,{passive:true});
  on(row,"pointerdown",onPointerDown);
  on(row,"pointermove",onPointerMove);
  on(row,"pointerup",endDrag);
  on(row,"pointercancel",endDrag);
  on(row,"pointerleave",endDrag);
  on(row,"click",onRowClick,true);
  on(wrap,"pointerenter",()=>{
    hovered=true;
  });
  on(wrap,"pointerleave",()=>{
    hovered=false;
  });
  on(window,"resize",onResize);
  on(document,"visibilitychange",onVisibility);

  updateArrows();
  startAutoplay();
  relatedCarouselCleanup=()=>{
    stopAutoplay();
    if(frame!==null&&typeof window.cancelAnimationFrame==="function"){
      window.cancelAnimationFrame(frame);
      frame=null;
    }
    clearTimeout(swallowTimer);
    cleanups.forEach(fn=>fn());
    cleanups.length=0;
    row.classList.remove("dragging");
  };
}

function currentSlideIndex(){
  const slides=$("pvSlides");
  if(!slides)return 0;
  const count=slides.querySelectorAll(".pv-slide").length;
  if(!count)return 0;
  return Math.max(0,Math.min(count-1,Math.round(slides.scrollLeft/Math.max(1,slides.clientWidth))));
}

function updateGalleryActive(){
  const index=currentSlideIndex();
  document.querySelectorAll("#productView [data-goto]").forEach(btn=>{
    const active=Number(btn.dataset.goto)===index;
    if(active)btn.classList.add("active");
    else btn.classList.remove("active");
  });
}

function galleryGoTo(index){
  const slides=$("pvSlides");
  if(!slides)return;
  const list=slides.querySelectorAll(".pv-slide");
  if(!list.length)return;
  const clamped=Math.max(0,Math.min(list.length-1,index));
  const target=list[clamped];
  const left=(target.getBoundingClientRect().left-slides.getBoundingClientRect().left)+slides.scrollLeft;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  slides.scrollTo({left,behavior:reduced?"auto":"smooth"});
  document.querySelectorAll("#productView [data-goto]").forEach(btn=>{
    const active=Number(btn.dataset.goto)===clamped;
    if(active)btn.classList.add("active");
    else btn.classList.remove("active");
  });
}

/* Put the gallery back on the same slide after a language re-render. */
function restoreGalleryPosition(index){
  const slides=$("pvSlides");
  if(!slides||!index)return;
  const list=slides.querySelectorAll(".pv-slide");
  if(!list.length)return;
  const clamped=Math.max(0,Math.min(list.length-1,index));
  const target=list[clamped];
  slides.scrollLeft=(target.getBoundingClientRect().left-slides.getBoundingClientRect().left)+slides.scrollLeft;
  updateGalleryActive();
}

function bindGalleryScroll(){
  const slides=$("pvSlides");
  if(!slides)return;
  slides.addEventListener("scroll",updateGalleryActive,{passive:true});
}

function positionBackBtn(){
  const header=document.querySelector("header");
  const btn=$("backBtn");
  if(!header||!btn)return;
  btn.style.top=(header.offsetHeight+8)+"px";
}

function openProduct(id){
  const product=P.find(p=>p.id===Number(id));
  if(!product)return;
  const already=document.body.classList.contains("viewing-product");
  if(!already){
    homeScrollY=window.scrollY;
    homeTitle=document.title;
  }
  viewingProductId=product.id;
  reviewMessage=null;
  relatedForView=relatedProducts(product);
  stopRelatedCarousel();
  const view=$("productView");
  view.innerHTML=productViewHTML(product);
  view.hidden=false;
  document.body.classList.add("viewing-product");
  const back=$("backBtn");
  if(back){
    back.hidden=false;
    positionBackBtn();
  }
  bindGalleryScroll();
  const relatedWrap=view.querySelector(".rel-wrap");
  if(relatedWrap)initRelatedCarousel(relatedWrap);
  window.scrollTo(0,0);
  const title=view.querySelector(".pv-title");
  if(title){
    try{
      title.focus({preventScroll:true});
    }catch(e){
      title.focus();
    }
  }
  document.title=productDocumentTitle(product);
  loadReviews(product.id);
}

function closeProduct(){
  stopRelatedCarousel();
  const view=$("productView");
  const wasViewing=document.body.classList.contains("viewing-product");
  document.body.classList.remove("viewing-product");
  if(view){
    view.hidden=true;
    view.innerHTML="";
  }
  viewingProductId=null;
  reviewMessage=null;
  relatedForView=[];
  const back=$("backBtn");
  if(back)back.hidden=true;
  document.title=homeTitle||homeDocumentTitle();
  if(wasViewing)window.scrollTo(0,homeScrollY);
  productNavFromSite=false;
}

function routeFromHash(){
  stopRelatedCarousel();
  const hash=window.location.hash||"";
  const match=/^#product-(\d+)$/.exec(hash);
  if(!match){
    pendingProductId=null;
    if(document.body.classList.contains("viewing-product"))closeProduct();
    return;
  }
  const id=Number(match[1]);
  if(productsState==="loading"){
    pendingProductId=id;
    return;
  }
  if(productsState!=="ready"){
    pendingProductId=null;
    if(document.body.classList.contains("viewing-product"))closeProduct();
    history.replaceState(null,"",window.location.pathname+window.location.search);
    return;
  }
  const product=P.find(p=>Number(p.id)===id);
  if(!product){
    pendingProductId=null;
    if(document.body.classList.contains("viewing-product"))closeProduct();
    history.replaceState(null,"",window.location.pathname+window.location.search);
    return;
  }
  pendingProductId=null;
  openProduct(product.id);
}

function onBackClick(){
  if(productNavFromSite){
    history.back();
    return;
  }
  if(/^#product-\d+$/.test(window.location.hash||""))history.replaceState(null,"",window.location.pathname+window.location.search);
  closeProduct();
}

function onProductViewClick(event){
  const ratingLink=event.target.closest("[data-review-scroll]");
  if(ratingLink){
    event.preventDefault();
    const section=$("pvReviews");
    if(section)section.scrollIntoView({behavior:"smooth",block:"start"});
    return;
  }
  const star=event.target.closest("[data-review-star]");
  if(star){
    setReviewPicker(Number(star.dataset.reviewStar));
    return;
  }
  const more=event.target.closest("[data-review-more]");
  if(more){
    loadMoreReviews(viewingProductId);
    return;
  }
  const retry=event.target.closest("[data-review-retry]");
  if(retry){
    loadReviews(viewingProductId,{force:true});
    return;
  }
  const remove=event.target.closest("[data-review-delete]");
  if(remove){
    handleReviewDelete(remove);
    return;
  }
  const nav=event.target.closest("[data-slide-nav]");
  if(nav){
    const slides=$("pvSlides");
    const count=slides?slides.querySelectorAll(".pv-slide").length:0;
    if(count<2)return;
    const delta=Number(nav.dataset.slideNav)||0;
    const next=(currentSlideIndex()+delta+count)%count;
    galleryGoTo(next);
    return;
  }
  const goto=event.target.closest("[data-goto]");
  if(goto){
    const index=Number(goto.dataset.goto);
    if(Number.isInteger(index))galleryGoTo(index);
    return;
  }
  const buy=event.target.closest("[data-buy-now]");
  if(buy){
    if(buy.disabled)return;
    const id=Number(buy.dataset.buyNow);
    const product=P.find(p=>p.id===id);
    if(!product||product.o)return;
    if(!cart[id])add(id,firstQtyFor(product));
    open_();
  }
}

/* ===== PRODUCT REVIEWS ===== */
/* #pvReviews / #pvReviewBody / #pvRatingLink / #rvForm | productViewHTML() and the review helpers below */
const REVIEW_DRAFT_KEY="mb_review_draft_v1";
const REVIEW_DRAFT_MAX_AGE=30*60*1000;
const REVIEWS_PAGE=10;
const REVIEW_MAX=1000;
const reviewsCache=new Map();
let reviewsLoadToken=0;
let reviewSaving=false;
let reviewResumeDone=false;
let sessionChecked=false;
let reviewRestore=null;
let reviewFlash=null;
let reviewMessage=null;

function reviewsSectionHTML(product){
  return `<section class="pv-card" id="pvReviews" data-product="${esc(product.id)}"><h2>${esc(t("reviewsTitle"))}</h2><div id="pvReviewBody">${esc(t("reviewsLoading"))}</div></section>`;
}

/* forLang defaults to Bengali so the admin reviews tab stays Bengali in both languages. */
function reviewStarsHTML(value,forLang){
  const language=forLang==="en"?"en":"bn";
  const digits=n=>language==="en"?String(n):bnDigits(n);
  const filled=Math.max(0,Math.min(5,Math.round(Number(value)||0)));
  let stars="";
  for(let n=1;n<=5;n++){
    stars+=`<span class="rv-star${n<=filled?" on":""}" aria-hidden="true">${n<=filled?"★":"☆"}</span>`;
  }
  const label=tForLang(language,"starAria",{max:digits(5),n:digits(filled)});
  return `<span class="rv-stars" role="img" aria-label="${esc(label)}">${stars}</span>`;
}

function reviewFirstName(value,forLang){
  const language=forLang==="en"?"en":"bn";
  const text=String(value==null?"":value).trim();
  if(!text)return tForLang(language,"customerFallback");
  return text.split(/\s+/)[0];
}

function reviewDate(value,forLang){
  if(!value)return "";
  const language=forLang==="en"?"en":"bn";
  try{
    const date=new Date(value);
    if(Number.isNaN(date.getTime()))return "";
    return date.toLocaleDateString(dateLocaleFor(language),{day:"numeric",month:"long",year:"numeric",timeZone:"Asia/Dhaka"});
  }catch(e){
    return "";
  }
}

function reviewItemHTML(review){
  const name=reviewFirstName(review&&review.author_name,lang);
  const verified=review&&review.verified?`<span class="rv-verified">${esc(t("reviewVerified"))}</span>`:"";
  const when=reviewDate(review&&review.created_at,lang);
  const comment=String((review&&review.comment)||"").trim();
  const body=comment?`<p class="rv-comment">${esc(comment).replace(/\r\n?/g,"\n").replace(/\n/g,"<br>")}</p>`:"";
  return `<article class="rv-item"><div class="rv-item-head"><strong>${esc(name)}</strong>${verified}${when?`<span class="rv-date">${esc(when)}</span>`:""}</div><div class="rv-item-stars">${reviewStarsHTML(review&&review.rating,lang)}</div>${body}</article>`;
}

function reviewStatNumber(row,keys){
  if(!row)return 0;
  for(const key of keys){
    const value=row[key];
    if(value==null||value==="")continue;
    const number=Number(value);
    if(Number.isFinite(number))return number;
  }
  return 0;
}

function reviewStarKeys(n){
  const word=["","one","two","three","four","five"][n];
  return [`star_${n}`,`stars_${n}`,`rating_${n}`,`ratings_${n}`,`count_${n}`,`${n}_star`,`${n}_stars`,`${n}_count`,`star${n}`,`stars${n}`,`${word}_star`,`${word}_stars`,`${word}_count`,`${word}_star_count`,`r${n}`];
}

function reviewStatsFromRow(row,fallbackTotal){
  let avg=reviewStatNumber(row,["average_rating","avg_rating","average_stars","avg_stars","rating_average","rating_avg","average","avg","rating"]);
  let total=reviewStatNumber(row,["review_count","total_reviews","rating_count","total_ratings","ratings_count","total_count","count","reviews","total"]);
  const stars={1:0,2:0,3:0,4:0,5:0};
  for(let n=1;n<=5;n++){
    stars[n]=reviewStatNumber(row,reviewStarKeys(n));
  }
  const object=row&&(row.rating_counts||row.star_counts||row.ratings||row.rating_breakdown||row.distribution);
  if(object&&typeof object==="object"){
    for(let n=1;n<=5;n++){
      const keys=reviewStarKeys(n);
      for(const key of keys.concat([String(n)])){
        if(!stars[n]&&object[key]!=null)stars[n]=Number(object[key])||0;
      }
    }
  }
  let starSum=0;
  for(let n=1;n<=5;n++)starSum+=stars[n];
  if(!total&&fallbackTotal)total=Number(fallbackTotal)||0;
  if(!total&&starSum)total=starSum;
  if(!avg&&starSum)avg=reviewAverageFromStars(stars,starSum);
  if(!Number.isFinite(avg)||avg<0)avg=0;
  return {avg,total,stars,starSum};
}

function reviewAverageFromStars(stars,starSum){
  if(!starSum)return 0;
  let weighted=0;
  for(let n=1;n<=5;n++)weighted+=n*(stars[n]||0);
  return weighted/starSum;
}

function reviewBarsHTML(stats){
  let rows="";
  for(let star=5;star>=1;star--){
    const count=stats.stars[star]||0;
    const pct=stats.total>0?Math.round((count/stats.total)*100):0;
    rows+=`<div class="rv-bar-row"><span class="rv-bar-label">${bn(star)} ★</span><span class="rv-bar-track" aria-hidden="true"><span class="rv-bar-fill" style="width:${pct}%"></span></span><span class="rv-bar-pct">${bn(pct)}%</span></div>`;
  }
  return `<div class="rv-bars">${rows}</div>`;
}

/* "(N reviews)" uses the singular form in English when N is 1. */
function reviewCountText(total){
  const count=Number(total)||0;
  if(lang==="en")return t(count===1?"reviewCountOne":"reviewCount",{count:bn(count)});
  return t("reviewCount",{count:bn(count)});
}

function reviewSummaryHTML(stats){
  return `<div class="rv-summary"><div class="rv-summary-left"><div class="rv-avg">${bn(stats.avg.toFixed(1))}</div>${reviewStarsHTML(stats.avg,lang)}<div class="rv-count">${esc(reviewCountText(stats.total))}</div></div>${reviewBarsHTML(stats)}</div>`;
}

/* forLang defaults to Bengali so the admin reviews tab stays Bengali in both languages. */
function reviewStatusHTML(status,forLang){
  const language=forLang==="en"?"en":"bn";
  const keys={pending:"reviewStatusPending",approved:"reviewStatusApproved",rejected:"reviewStatusRejected"};
  const cls=status==="approved"||status==="rejected"?status:"pending";
  const key=keys[cls];
  return `<div class="rv-status"><span class="rv-pill ${cls}">${esc(tForLang(language,key))}</span></div>`;
}

function reviewFormHTML(productId,own,message){
  const rating=own?Math.max(0,Math.min(5,Math.round(Number(own.rating)||0))):0;
  const comment=own&&own.comment!=null?String(own.comment):"";
  const heading=own?t("yourReview"):t("writeReview");
  const status=own?reviewStatusHTML(own.status,lang):"";
  const submitLabel=own?t("updateReview"):t("submitReview");
  const hint=own?`<p class="rv-hint">${esc(t("updateReviewHint"))}</p>`:"";
  const deleteButton=own?`<button type="button" class="rv-delete" data-review-delete="${esc(own.id)}">${esc(t("deleteReview"))}</button>`:"";
  const guestNote=customerUser?"":`<p class="rv-guest-note">${esc(t("reviewGuestNote"))}</p>`;
  const kind=message&&validReviewKind(message.kind)?message.kind:"";
  const messageHTML=message&&message.key?`<div class="rv-msg${kind?" "+kind:""}" id="rvMsg" role="status" aria-live="polite" data-key="${esc(message.key)}" data-kind="${kind}">${esc(t(message.key))}</div>`:'<div class="rv-msg" id="rvMsg" role="status" aria-live="polite"></div>';
  const stars=[1,2,3,4,5].map(n=>`<button type="button" class="rv-star-btn${n<=rating?" on":""}" role="radio" aria-checked="${n===rating}" aria-label="${esc(t("starAria",{max:bn(5),n:bn(n)}))}" data-review-star="${n}">${n<=rating?"★":"☆"}</button>`).join("");
  return `<div class="rv-form-wrap" id="rvFormWrap">
    <h3>${esc(heading)}</h3>
    ${status}
    <form id="rvForm" data-product="${esc(productId)}" novalidate>
      <div class="rv-picker" id="rvPicker" role="radiogroup" aria-label="${esc(t("ratingPickerAria"))}" data-rating="${rating}">${stars}</div>
      <label class="rv-label" for="rvComment">${esc(t("reviewCommentLabel"))}</label>
      <textarea id="rvComment" maxlength="${REVIEW_MAX}" rows="4" placeholder="${esc(t("reviewCommentPlaceholder"))}">${esc(comment)}</textarea>
      <div class="rv-counter"><span id="rvCount">${bn(comment.length)}</span>/${bn(REVIEW_MAX)}</div>
      ${messageHTML}
      <button type="submit" class="rv-submit" id="rvSubmit">${esc(submitLabel)}</button>
      ${hint}
      ${deleteButton}
    </form>
    ${guestNote}
  </div>`;
}

function reviewListHTML(entry){
  const items=entry.reviews.length?entry.reviews.map(reviewItemHTML).join(""):"";
  const more=entry.reviews.length<entry.total?`<button type="button" class="rv-more" data-review-more="1">${esc(t("reviewMore"))}</button>`:"";
  return {items,more};
}

function renderReviewList(entry){
  const list=$("rvList");
  const more=$("rvMoreWrap");
  if(!list||!more)return;
  const html=reviewListHTML(entry);
  list.innerHTML=html.items;
  more.innerHTML=html.more;
}

function takeReviewFlash(productId){
  if(reviewFlash&&reviewFlash.productId===Number(productId)){
    const flash=reviewFlash;
    reviewFlash=null;
    return flash;
  }
  return null;
}

function updateRatingLink(entry){
  const link=$("pvRatingLink");
  if(!link)return;
  if(!entry.stats.total){
    link.hidden=true;
    link.innerHTML="";
    return;
  }
  link.hidden=false;
  link.innerHTML=`${reviewStarsHTML(entry.stats.avg,lang)}<span class="rv-rating-count">${esc(reviewCountText(entry.stats.total))}</span>`;
}

function showReviewsError(productId){
  if(viewingProductId!==Number(productId))return;
  const body=$("pvReviewBody");
  if(!body)return;
  body.innerHTML=`<div class="rv-error"><p>${esc(t("reviewsLoadError"))}</p><button type="button" class="rv-retry" data-review-retry="1">${esc(t("retry"))}</button></div>`;
  const link=$("pvRatingLink");
  if(link)link.hidden=true;
}

function renderReviews(productId,entry){
  if(viewingProductId!==Number(productId))return;
  const body=$("pvReviewBody");
  if(!body)return;
  updateRatingLink(entry);
  const summary=entry.stats.total>0?reviewSummaryHTML(entry.stats):`<p class="rv-empty">${esc(t("reviewEmpty"))}</p>`;
  const list=reviewListHTML(entry);
  const flash=takeReviewFlash(productId);
  if(flash)reviewMessage={productId:Number(productId),key:flash.key,kind:validReviewKind(flash.kind)};
  const message=reviewMessage&&reviewMessage.productId===Number(productId)?reviewMessage:null;
  body.innerHTML=`<div id="rvSummary">${summary}</div><div id="rvList">${list.items}</div><div id="rvMoreWrap">${list.more}</div><div id="rvFormSlot">${reviewFormHTML(productId,entry.own,message)}</div>`;
  updateReviewCounter();
  renderReviewMessage();
}

async function loadReviews(productId,options){
  const id=Number(productId);
  if(!Number.isInteger(id))return;
  const force=!!(options&&options.force);
  const uid=customerUser?customerUser.id:null;
  const cached=reviewsCache.get(id);
  if(!force&&cached&&cached.userId===uid){
    renderReviews(id,cached);
    return;
  }
  const body=$("pvReviewBody");
  if(body)body.innerHTML=`<div class="rv-loading">${esc(t("reviewsLoading"))}</div>`;
  if(!sb){
    console.error("reviews load failed: Supabase is not configured");
    showReviewsError(id);
    return;
  }
  const token=++reviewsLoadToken;
  try{
    const statsQuery=sb.from("product_rating_stats").select("*").eq("product_id",id).maybeSingle();
    const reviewsQuery=sb.from("product_reviews").select("*",{count:"exact"}).eq("product_id",id).eq("status","approved").order("created_at",{ascending:false}).range(0,REVIEWS_PAGE-1);
    const ownQuery=customerUser?sb.from("product_reviews").select("*").eq("product_id",id).eq("user_id",customerUser.id).maybeSingle():Promise.resolve({data:null,error:null});
    const [statsRes,reviewsRes,ownRes]=await Promise.all([statsQuery,reviewsQuery,ownQuery]);
    if(token!==reviewsLoadToken||viewingProductId!==id)return;
    const currentUid=customerUser?customerUser.id:null;
    if(uid!==currentUid){
      loadReviews(id,{force:true});
      return;
    }
    if(statsRes.error||reviewsRes.error||ownRes.error){
      console.error("reviews load failed:",statsRes.error||reviewsRes.error||ownRes.error);
      showReviewsError(id);
      return;
    }
    const reviews=Array.isArray(reviewsRes.data)?reviewsRes.data:[];
    const countValue=reviewsRes.count==null?NaN:Number(reviewsRes.count);
    const total=Number.isFinite(countValue)?countValue:reviews.length;
    const stats=reviewStatsFromRow(statsRes.data,total);
    if(Number.isFinite(countValue))stats.total=countValue;
    if(stats.total>0&&stats.starSum===0){
      const counts=await Promise.all([1,2,3,4,5].map(n=>sb.from("product_reviews").select("*",{count:"exact",head:true}).eq("product_id",id).eq("status","approved").eq("rating",n)));
      if(token!==reviewsLoadToken||viewingProductId!==id)return;
      const latestUid=customerUser?customerUser.id:null;
      if(uid!==latestUid){
        loadReviews(id,{force:true});
        return;
      }
      counts.forEach((result,index)=>{
        if(!result.error)stats.stars[index+1]=Number(result.count)||0;
      });
      stats.starSum=Object.keys(stats.stars).reduce((sum,n)=>sum+Number(stats.stars[n]||0),0);
      if(!stats.avg&&stats.starSum)stats.avg=reviewAverageFromStars(stats.stars,stats.starSum);
    }
    const entry={userId:uid,stats,reviews,total,own:ownRes.data||null,loadingMore:false};
    reviewsCache.set(id,entry);
    renderReviews(id,entry);
  }catch(error){
    if(token!==reviewsLoadToken||viewingProductId!==id)return;
    console.error("reviews load failed:",error);
    showReviewsError(id);
  }
}

async function loadMoreReviews(productId){
  const id=Number(productId);
  const entry=reviewsCache.get(id);
  if(!entry||entry.loadingMore||entry.reviews.length>=entry.total)return;
  if(!sb)return;
  entry.loadingMore=true;
  const more=$("rvMoreWrap")?$("rvMoreWrap").querySelector("[data-review-more]"):null;
  if(more){
    more.disabled=true;
    more.textContent=t("reviewLoadingMore");
  }
  const from=entry.reviews.length;
  const to=from+REVIEWS_PAGE-1;
  try{
    const {data,error,count}=await sb.from("product_reviews").select("*",{count:"exact"}).eq("product_id",id).eq("status","approved").order("created_at",{ascending:false}).range(from,to);
    if(error)throw error;
    if(viewingProductId!==id||reviewsCache.get(id)!==entry)return;
    const rows=Array.isArray(data)?data:[];
    const seen=new Set(entry.reviews.map(review=>String(review.id)));
    rows.forEach(review=>{
      if(!seen.has(String(review.id)))entry.reviews.push(review);
    });
    const countValue=count==null?NaN:Number(count);
    if(Number.isFinite(countValue))entry.total=countValue;
    renderReviewList(entry);
  }catch(error){
    if(viewingProductId!==id||reviewsCache.get(id)!==entry)return;
    console.error("reviews load failed:",error);
    if(more){
      more.disabled=false;
      more.textContent=t("reviewMore");
    }
    showReviewMessage("reviewsLoadError","bad");
  }finally{
    entry.loadingMore=false;
  }
}

function setReviewPicker(rating){
  const picker=$("rvPicker");
  if(!picker)return;
  const value=Math.max(0,Math.min(5,Math.round(Number(rating)||0)));
  picker.dataset.rating=String(value);
  picker.querySelectorAll("[data-review-star]").forEach(button=>{
    const star=Number(button.dataset.reviewStar);
    const on=star<=value;
    button.classList.toggle("on",on);
    button.setAttribute("aria-checked",String(star===value));
    button.textContent=on?"★":"☆";
  });
}

function reviewPickerValue(){
  const picker=$("rvPicker");
  return picker?Number(picker.dataset.rating)||0:0;
}

function updateReviewCounter(){
  const comment=$("rvComment");
  const counter=$("rvCount");
  if(!comment||!counter)return;
  counter.textContent=bn(comment.value.length);
}

function validReviewKind(kind){
  return kind==="ok"||kind==="bad"||kind==="info"?kind:"";
}

function showReviewMessage(key,kind){
  reviewMessage={productId:viewingProductId,key,kind:validReviewKind(kind)};
  renderReviewMessage();
}

function renderReviewMessage(){
  const box=$("rvMsg");
  if(!box)return;
  if(!reviewMessage||reviewMessage.productId!==viewingProductId){
    box.className="rv-msg";
    box.textContent="";
    delete box.dataset.key;
    delete box.dataset.kind;
    return;
  }
  box.className="rv-msg"+(reviewMessage.kind?" "+reviewMessage.kind:"");
  box.dataset.key=reviewMessage.key;
  box.dataset.kind=reviewMessage.kind;
  box.textContent=t(reviewMessage.key);
}

function restoreReviewFormState(state){
  if(!state||state.productId!==viewingProductId)return;
  const form=$("rvForm");
  if(!form)return;
  setReviewPicker(state.rating);
  const comment=$("rvComment");
  if(comment)comment.value=state.comment;
  updateReviewCounter();
}

async function onReviewSubmit(event){
  const form=event.target.closest("#rvForm");
  if(!form)return;
  event.preventDefault();
  const productId=Number(form.dataset.product);
  if(!Number.isInteger(productId))return;
  const rating=reviewPickerValue();
  if(!(rating>=1&&rating<=5)){
    showReviewMessage("errReviewRating","bad");
    return;
  }
  const comment=$("rvComment")?$("rvComment").value.trim():"";
  if(!customerUser){
    writeStore(REVIEW_DRAFT_KEY,{ts:Date.now(),productId,rating,comment});
    showReviewMessage("errReviewSignIn","info");
    startGoogleSignIn(false);
    return;
  }
  await saveReview(productId,rating,comment);
}

async function saveReview(productId,rating,comment){
  if(reviewSaving)return false;
  if(!sb){
    showReviewMessage("errReviewSave","bad");
    return false;
  }
  if(!customerUser){
    showReviewMessage("errReviewSignIn","info");
    return false;
  }
  reviewSaving=true;
  const button=$("rvSubmit");
  const label=button?button.textContent:"";
  if(button){
    button.disabled=true;
    button.textContent=t("reviewSubmitSaving");
  }
  let error=null;
  try{
    const result=await sb.from("product_reviews").upsert({product_id:productId,user_id:customerUser.id,rating,comment:comment.trim()||null,status:"pending"},{onConflict:"product_id,user_id"});
    error=result.error||null;
  }catch(e){
    error=e;
  }
  if(error){
    reviewSaving=false;
    if(button){
      button.disabled=false;
      button.textContent=label;
    }
    console.error("review save failed:",error);
    if(viewingProductId===Number(productId))showReviewMessage("errReviewSave","bad");
    return false;
  }
  clearStore(REVIEW_DRAFT_KEY);
  reviewsCache.delete(productId);
  reviewFlash={productId,key:"reviewThanks",kind:"ok"};
  await loadReviews(productId,{force:true});
  reviewSaving=false;
  if(viewingProductId===Number(productId))showReviewMessage("reviewThanks","ok");
  return true;
}

function handleReviewDelete(button){
  if(!customerUser){
    showReviewMessage("errReviewDeleteSignIn","info");
    return;
  }
  if(button.dataset.confirm!=="1"){
    button.dataset.confirm="1";
    button.textContent=t("reviewDeleteConfirm");
    return;
  }
  deleteReview(button.dataset.reviewDelete,button);
}

async function deleteReview(id,button){
  if(!id||!sb)return;
  const productId=viewingProductId;
  button.disabled=true;
  button.textContent=t("reviewDeleting");
  let error=null;
  try{
    const result=await sb.from("product_reviews").delete().eq("id",id);
    error=result.error||null;
  }catch(e){
    error=e;
  }
  if(error){
    console.error("review delete failed:",error);
    button.disabled=false;
    button.dataset.confirm="";
    button.textContent=t("deleteReview");
    if(viewingProductId===productId)showReviewMessage("errReviewDelete","bad");
    return;
  }
  if(!productId)return;
  reviewsCache.delete(productId);
  reviewFlash={productId,key:"reviewDeleted",kind:"ok"};
  await loadReviews(productId,{force:true});
}

function maybeResumeReview(){
  if(reviewResumeDone)return;
  if(productsState!=="ready")return;
  if(!sessionChecked)return;
  const draft=readStore(REVIEW_DRAFT_KEY);
  if(!draft||typeof draft!=="object"){
    reviewResumeDone=true;
    return;
  }
  const ts=Number(draft.ts);
  const productId=Number(draft.productId);
  const rating=Number(draft.rating);
  const comment=typeof draft.comment==="string"?draft.comment:"";
  if(!Number.isFinite(ts)||Date.now()-ts>REVIEW_DRAFT_MAX_AGE||!Number.isInteger(productId)||!Number.isInteger(rating)||rating<1||rating>5){
    clearStore(REVIEW_DRAFT_KEY);
    reviewResumeDone=true;
    return;
  }
  reviewResumeDone=true;
  reviewRestore={productId,rating,comment};
  if(!P.some(product=>Number(product.id)===productId)){
    reviewRestore=null;
    clearStore(REVIEW_DRAFT_KEY);
    return;
  }
  window.location.hash="#product-"+productId;
  waitForReviewForm(productId,0);
}

function waitForReviewForm(productId,tries){
  if(!reviewRestore||reviewRestore.productId!==productId)return;
  const form=$("rvForm");
  if(viewingProductId!==productId||!form){
    if(tries>=40){
      reviewRestore=null;
      clearStore(REVIEW_DRAFT_KEY);
      return;
    }
    setTimeout(()=>waitForReviewForm(productId,tries+1),100);
    return;
  }
  const draft=reviewRestore;
  reviewRestore=null;
  setReviewPicker(draft.rating);
  const comment=$("rvComment");
  if(comment)comment.value=draft.comment;
  updateReviewCounter();
  if(customerUser){
    saveReview(productId,draft.rating,draft.comment);
    return;
  }
  showReviewMessage("authFail","bad");
  clearStore(REVIEW_DRAFT_KEY);
}

function syncReviewAuthUI(){
  const productId=viewingProductId;
  if(!productId)return;
  const entry=reviewsCache.get(productId);
  if(!entry)return;
  const uid=customerUser?customerUser.id:null;
  if(entry.userId!==uid){
    reviewsCache.delete(productId);
    loadReviews(productId,{force:true});
  }
}

$("productView").addEventListener("click",onProductControlClick);
$("productView").addEventListener("click",onProductViewClick);
$("productView").addEventListener("click",onCardNavigateClick);
$("productView").addEventListener("submit",onReviewSubmit);
$("productView").addEventListener("input",event=>{
  if(event.target&&event.target.id==="rvComment")updateReviewCounter();
});
$("productView").addEventListener("keydown",event=>{
  const star=event.target&&event.target.closest?event.target.closest("[data-review-star]"):null;
  if(!star)return;
  if(event.key!=="ArrowRight"&&event.key!=="ArrowLeft"&&event.key!=="ArrowUp"&&event.key!=="ArrowDown")return;
  event.preventDefault();
  const step=event.key==="ArrowRight"||event.key==="ArrowUp"?1:-1;
  const next=Math.max(1,Math.min(5,Number(star.dataset.reviewStar)+step));
  setReviewPicker(next);
  const picker=$("rvPicker");
  const target=picker?picker.querySelector(`[data-review-star="${next}"]`):null;
  if(target)target.focus();
});
$("backBtn").addEventListener("click",onBackClick);
window.addEventListener("hashchange",routeFromHash);
window.addEventListener("resize",()=>{
  const back=$("backBtn");
  if(back&&!back.hidden)positionBackBtn();
});
/* হেডার/মোবাইল মেনুর অ্যাঙ্কর লিংক ডিটেইলস পেজ থেকে চাপলে আগে ভিউ বন্ধ হয় */
document.addEventListener("click",event=>{
  const link=event.target.closest('a[href="#menu"],a[href="#contact"],a[href="#top"]');
  if(!link)return;
  if(document.body.classList.contains("viewing-product"))closeProduct();
});

bindHeroSearch();
renderStatusBar();
renderHeroChips();
grid();
render();
renderOrderFilters();
updateOrdersTabLabel();
renderReviewFilters();
updateReviewsTabLabel();
refreshProducts();
