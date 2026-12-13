/**
 * PhotoStudio AI - Ready-Made Bangladeshi Documents & Photo CV Studio (js/templates_studio.js)
 * Features:
 * 1. 10+ Ready-made Bangladeshi shop templates (Photo CV, Citizenship/Character Certificate,
 *    Experience Certificate, Name Correction Affidavit, Land Bayna Deed Draft, Shop/House Rent Agreement,
 *    Leave Application, Job Application, Bank/Office Request, Cash Memo / Quotation)
 * 2. Dynamic form fields per template -> instant A4 live fill
 * 3. Direct A4 Print, MS Word (.doc) Export, and 1-click Send to Computer Compose (for SutonnyMJ Bijoy conversion)
 */

(function () {
  'use strict';

  function todayBn() {
    return new Date().toLocaleDateString('bn-BD', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const TEMPLATES = [
    {
      id: 'cv_modern',
      category: 'সিভি (CV)',
      title: 'পাসপোর্ট ছবি-সহ আধুনিক সিভি (CV)',
      desc: 'চাকরি বা অফিসের জন্য ছবি ও শিক্ষাগত ছক-সহ পূর্ণাঙ্গ জীবনবৃত্তান্ত',
      hasPhoto: true,
      fields: [
        { key: 'name', label: 'পূর্ণ নাম', placeholder: 'মোঃ রফিকুল ইসলাম', defaultVal: 'মোঃ রফিকুল ইসলাম' },
        { key: 'role', label: 'আবেদিত পদ / লক্ষ্য', placeholder: 'অফিস সহকারী ও কম্পিউটার অপারেটর', defaultVal: 'অফিস সহকারী ও কম্পিউটার অপারেটর' },
        { key: 'mobile', label: 'মোবাইল নম্বর', placeholder: '০১৭XXXXXXXX', defaultVal: '০১৭১২-৩৪৫৬৭৮' },
        { key: 'email', label: 'ইমেইল', placeholder: 'name@email.com', defaultVal: 'rafiqul.bd@email.com' },
        { key: 'father', label: 'পিতার নাম', placeholder: 'মোঃ আব্দুল করিম', defaultVal: 'মোঃ আব্দুল করিম' },
        { key: 'mother', label: 'মাতার নাম', placeholder: 'মোছাঃ রাহেলা বেগম', defaultVal: 'মোছাঃ রাহেলা বেগম' },
        { key: 'dob', label: 'জন্ম তারিখ', placeholder: '১০/০৫/১৯৯৯', defaultVal: '১০/০৫/১৯৯৯' },
        { key: 'nid', label: 'জাতীয় পরিচয়পত্র (NID)', placeholder: '১৯৯৯২৬XXXXXXXXX', defaultVal: '১৯৯৯২৬১২৩৪৫৬৭' },
        { key: 'present_addr', label: 'বর্তমান ঠিকানা', placeholder: 'বাসা-১২, রোড-৪, মিরপুর, ঢাকা', defaultVal: 'বাসা-১২, রোড-৪, মিরপুর-১০, ঢাকা-১২১৬' },
        { key: 'perm_addr', label: 'স্থায়ী ঠিকানা', placeholder: 'গ্রাম, ডাকঘর, উপজেলা, জেলা', defaultVal: 'গ্রাম: সোনাপুর, ডাকঘর: বড়বাড়ী, উপজেলা: সদর, জেলা: কুমিল্লা' },
        { key: 'edu_degree', label: 'স্নাতক / ডিগ্রি তথ্য', placeholder: 'বি.এ (পাস), জাতীয় বিশ্ববিদ্যালয়, ২০২০, সিজিপিএ ৩.২০', defaultVal: 'বি.এ (পাস), জাতীয় বিশ্ববিদ্যালয়, ২০২১, সিজিপিএ ৩.২০' },
        { key: 'edu_hsc', label: 'এইচ.এস.সি (HSC)', placeholder: 'মানবিক, ঢাকা বোর্ড, ২০১৭, জিপিএ ৪.২৫', defaultVal: 'মানবিক, কুমিল্লা বোর্ড, ২০১৭, জিপিএ ৪.২৫' },
        { key: 'edu_ssc', label: 'এস.এস.সি (SSC)', placeholder: 'সাধারণ, ঢাকা বোর্ড, ২০১৫, জিপিএ ৪.৫০', defaultVal: 'সাধারণ, কুমিল্লা বোর্ড, ২০১৫, জিপিএ ৪.৫০' },
        { key: 'skills', label: 'কম্পিউটার ও অন্যান্য দক্ষতা', type: 'textarea', defaultVal: 'এমএস ওয়ার্ড, এক্সেল, পাওয়ারপয়েন্ট, বাংলা (বিজয় ও অভ্র) ও ইংরেজি দ্রুত টাইপিং এবং অনলাইন ডকুমেন্ট প্রসেসিং।' },
        { key: 'experience', label: 'কর্মঅভিজ্ঞতা', type: 'textarea', defaultVal: '২ বছর — স্টুডিও ও কম্পিউটার অপারেটর হিসেবে দৈনন্দিন দাপ্তরিক নথি কম্পোজ ও গ্রাহক সেবা প্রদান।' },
      ],
      render(v, photoDataUrl) {
        const photoHtml = photoDataUrl
          ? `<img src="${photoDataUrl}" style="width:110px;height:135px;object-fit:cover;border:2px solid #334155;border-radius:6px;" />`
          : `<div style="width:110px;height:135px;border:1.5px dashed #64748b;display:flex;align-items:center;justify-content:center;font-size:11px;color:#64748b;text-align:center;">পাসপোর্ট<br/>ছবি</div>`;
        return `
          <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #1e293b;padding-bottom:12px;margin-bottom:14px;">
            <div>
              <h1 style="margin:0;font-size:22px;color:#0f172a;">${esc(v.name)}</h1>
              <p style="margin:4px 0;font-size:13px;font-weight:700;color:#2563eb;">${esc(v.role)}</p>
              <p style="margin:2px 0;font-size:12px;"><strong>মোবাইল:</strong> ${esc(v.mobile)} &nbsp;|&nbsp; <strong>ইমেইল:</strong> ${esc(v.email)}</p>
              <p style="margin:2px 0;font-size:12px;"><strong>বর্তমান ঠিকানা:</strong> ${esc(v.present_addr)}</p>
            </div>
            <div>${photoHtml}</div>
          </div>

          <h3>পেশাগত লক্ষ্য (Career Objective)</h3>
          <p>সততা, নিষ্ঠা ও পেশাগত দক্ষতা কাজে লাগিয়ে প্রতিষ্ঠানের উন্নয়ন ও সেবার মান বৃদ্ধিতে সক্রিয় ভূমিকা রাখা এবং নিজের দক্ষতা আরও সমৃদ্ধ করা।</p>

          <h3>শিক্ষাগত যোগ্যতা (Academic Qualification)</h3>
          <table>
            <thead><tr><th>পরীক্ষা</th><th>বিবরণ (বিভাগ, বোর্ড/বিশ্ববিদ্যালয়, সাল ও ফলাফল)</th></tr></thead>
            <tbody>
              <tr><td><strong>স্নাতক / ডিগ্রি</strong></td><td>${esc(v.edu_degree)}</td></tr>
              <tr><td><strong>এইচ.এস.সি (HSC)</strong></td><td>${esc(v.edu_hsc)}</td></tr>
              <tr><td><strong>এস.এস.সি (SSC)</strong></td><td>${esc(v.edu_ssc)}</td></tr>
            </tbody>
          </table>

          <h3>দক্ষতা ও কর্মঅভিজ্ঞতা</h3>
          <p><strong>কম্পিউটার দক্ষতা:</strong> ${esc(v.skills)}</p>
          <p><strong>কর্মঅভিজ্ঞতা:</strong> ${esc(v.experience)}</p>

          <h3>ব্যক্তিগত তথ্যাবলী (Personal Details)</h3>
          <table>
            <tbody>
              <tr><td style="width:35%"><strong>পিতার নাম</strong></td><td>${esc(v.father)}</td></tr>
              <tr><td><strong>মাতার নাম</strong></td><td>${esc(v.mother)}</td></tr>
              <tr><td><strong>জন্ম তারিখ</strong></td><td>${esc(v.dob)}</td></tr>
              <tr><td><strong>জাতীয় পরিচয়পত্র নং</strong></td><td>${esc(v.nid)}</td></tr>
              <tr><td><strong>স্থায়ী ঠিকানা</strong></td><td>${esc(v.perm_addr)}</td></tr>
              <tr><td><strong>জাতীয়তা ও ধর্ম</strong></td><td>বাংলাদেশী (জন্মসূত্রে)</td></tr>
            </tbody>
          </table>

          <p style="margin-top:24px;"><strong>অঙ্গীকারনামা:</strong> উপরে বর্ণিত সকল তথ্য আমার জ্ঞান ও বিশ্বাসমতে সম্পূর্ণ সত্য এবং নির্ভুল।</p>
          <div style="display:flex;justify-content:space-between;margin-top:34px;">
            <span>তারিখ: ${todayBn()}</span>
            <span style="border-top:1px solid #334155;padding-top:4px;min-width:150px;text-align:center;">স্বাক্ষর (${esc(v.name)})</span>
          </div>
        `;
      },
    },
    {
      id: 'citizenship_cert',
      category: 'প্রত্যয়নপত্র',
      title: 'নাগরিকত্ব ও চারিত্রিক প্রত্যয়নপত্র',
      desc: 'ইউনিয়ন পরিষদ / পৌরসভা / ওয়ার্ড কাউন্সিলর প্রত্যয়ন ফরম্যাট',
      fields: [
        { key: 'office_name', label: 'পরিষদ / পৌরসভার নাম', defaultVal: '১নং সদর ইউনিয়ন পরিষদ / পৌরসভা' },
        { key: 'upazila_dist', label: 'উপজেলা ও জেলা', defaultVal: 'উপজেলা: সদর, জেলা: কুমিল্লা' },
        { key: 'ref_no', label: 'স্মারক নং', defaultVal: 'ইউপি/প্রত্যয়ন/২০২৬/১০৫' },
        { key: 'name', label: 'ব্যক্তির নাম', defaultVal: 'মোঃ তানভীর আহমেদ' },
        { key: 'father', label: 'পিতা / স্বামীর নাম', defaultVal: 'মোঃ জসিম উদ্দিন' },
        { key: 'mother', label: 'মাতার নাম', defaultVal: 'মোছাঃ সালমা খাতুন' },
        { key: 'ward_village', label: 'গ্রাম ও ওয়ার্ড নং', defaultVal: 'গ্রাম: দক্ষিণপাড়া, ওয়ার্ড নং: ০৪' },
        { key: 'nid', label: 'NID / জন্ম নিবন্ধন নং', defaultVal: '১৯৯৮১২৩৪৫৬৭৮৯' },
      ],
      render(v) {
        return `
          <div style="text-align:center;border-bottom:2px double #1e293b;padding-bottom:10px;margin-bottom:16px;">
            <h2 style="margin:0;font-size:20px;">${esc(v.office_name)}</h2>
            <p style="margin:2px 0;font-size:13px;">${esc(v.upazila_dist)}</p>
            <h3 style="margin:10px auto 0;display:inline-block;padding:4px 18px;border:1.5px solid #1e293b;border-radius:20px;">নাগরিকত্ব ও চারিত্রিক প্রত্যয়নপত্র</h3>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:18px;">
            <span>স্মারক নং: ${esc(v.ref_no)}</span>
            <span>তারিখ: ${todayBn()}</span>
          </div>
          <p style="text-align:justify;line-height:2;">
            এই মর্মে প্রত্যয়ন করা যাইতেছে যে, <strong>${esc(v.name)}</strong>, পিতা/স্বামী: <strong>${esc(v.father)}</strong>, মাতা: <strong>${esc(v.mother)}</strong>, ${esc(v.ward_village)}, ${esc(v.upazila_dist)} (জাতীয় পরিচয়পত্র/জন্ম নিবন্ধন নং: <strong>${esc(v.nid)}</strong>)। তিনি অত্র এলাকার একজন স্থায়ী বাসিন্দা ও জন্মসূত্রে বাংলাদেশের নাগরিক। আমার জানামতে তিনি রাষ্ট্র বা সমাজবিরোধী কোনো কার্যকলাপে জড়িত নহেন এবং তাঁহার স্বভাব-চরিত্র ভালো।
          </p>
          <p style="margin-top:16px;">আমি তাঁহার জীবনের সর্বাঙ্গীণ মঙ্গল ও উন্নতি কামনা করি।</p>
          <div style="display:flex;justify-content:flex-end;margin-top:70px;">
            <div style="text-align:center;min-width:200px;">
              <p style="border-top:1px solid #1e293b;padding-top:6px;margin:0;"><strong>চেয়ারম্যান / মেয়র / কাউন্সিলর</strong></p>
              <p style="margin:2px 0;font-size:12px;">${esc(v.office_name)}</p>
            </div>
          </div>
        `;
      },
    },
    {
      id: 'experience_cert',
      category: 'প্রত্যয়নপত্র',
      title: 'অভিজ্ঞতার প্রত্যয়নপত্র (Experience)',
      desc: 'কর্মচারী বা কর্মকর্তার চাকরির অভিজ্ঞতা ও প্রশংসাপত্র',
      fields: [
        { key: 'company', label: 'প্রতিষ্ঠানের নাম', defaultVal: 'মেসার্স স্টার কম্পিউটার্স অ্যান্ড প্রিন্টিং' },
        { key: 'comp_addr', label: 'প্রতিষ্ঠানের ঠিকানা', defaultVal: 'স্টেশন রোড, ঢাকা-১২০০' },
        { key: 'emp_name', label: 'কর্মীর পূর্ণ নাম', defaultVal: 'মোঃ সোহেল রানা' },
        { key: 'father', label: 'পিতার নাম', defaultVal: 'মোঃ হাবিবুর রহমান' },
        { key: 'designation', label: 'পদবী', defaultVal: 'গ্রাফিক্স ডিজাইনার ও কম্পিউটার অপারেটর' },
        { key: 'duration', label: 'কর্মকাল (তারিখ হতে তারিখ)', defaultVal: '০১ জানুয়ারি ২০২৩ থেকে ১০ ডিসেম্বর ২০২৬ পর্যন্ত' },
      ],
      render(v) {
        return `
          <div style="text-align:center;border-bottom:2px solid #0f172a;padding-bottom:10px;margin-bottom:16px;">
            <h2 style="margin:0;font-size:20px;">${esc(v.company)}</h2>
            <p style="margin:3px 0;font-size:12px;">${esc(v.comp_addr)}</p>
          </div>
          <p style="text-align:right;font-size:13px;">তারিখ: ${todayBn()}</p>
          <h3 style="text-align:center;text-decoration:underline;margin:14px 0 20px;">অভিজ্ঞতার প্রত্যয়নপত্র</h3>
          <p style="text-align:justify;line-height:2;">
            এই মর্মে প্রত্যয়ন করা যাচ্ছে যে, <strong>${esc(v.emp_name)}</strong>, পিতা: <strong>${esc(v.father)}</strong>, আমাদের প্রতিষ্ঠানে বিগত <strong>${esc(v.duration)}</strong> পর্যন্ত অত্যন্ত দক্ষতা, সততা ও নিষ্ঠার সাথে <strong>"${esc(v.designation)}"</strong> পদে দায়িত্ব পালন করেছেন।
          </p>
          <p style="text-align:justify;line-height:2;">
            কর্মকালীন সময়ে তাঁহার আচরণ, সময়ানুবর্তিতা ও কাজের মান অত্যন্ত সন্তোষজনক ছিল। প্রতিষ্ঠানের কোনো পাওনা তাঁহার নিকট বকেয়া নেই। আমি তাঁহার ভবিষ্যৎ কর্মজীবনের সার্বিক সাফল্য কামনা করি।
          </p>
          <div style="display:flex;justify-content:flex-end;margin-top:70px;">
            <div style="text-align:center;min-width:210px;">
              <p style="border-top:1px solid #1e293b;padding-top:6px;margin:0;"><strong>স্বত্বাধিকারী / ব্যবস্থাপনা পরিচালক</strong></p>
              <p style="margin:2px 0;font-size:12px;">${esc(v.company)}</p>
            </div>
          </div>
        `;
      },
    },
    {
      id: 'affidavit_name',
      category: 'হলফনামা ও রশিদ',
      title: 'নাম / তথ্য সংশোধনের হলফনামা (Affidavit)',
      desc: 'NID, জন্ম নিবন্ধন বা সার্টিফিকেটে নাম/বানান ভুল সংশোধনের খসড়া',
      fields: [
        { key: 'court', label: 'আদালত / নোটারি পাবলিক', defaultVal: 'বিজ্ঞ সিনিয়র জুডিসিয়াল ম্যাজিস্ট্রেট / নোটারি পাবলিক, ঢাকা' },
        { key: 'person', label: 'হলফকারীর নাম', defaultVal: 'মোঃ সাইফুল ইসলাম' },
        { key: 'father', label: 'পিতার নাম', defaultVal: 'মৃত আবুল কালাম' },
        { key: 'address', label: 'ঠিকানা', defaultVal: 'গ্রাম: উত্তরপাড়া, থানা: সাভার, জেলা: ঢাকা' },
        { key: 'nid', label: 'জাতীয় পরিচয়পত্র নং', defaultVal: '১৯৯৫২৬৯৮৭৬৫৪৩' },
        { key: 'wrong_text', label: 'ভুল তথ্য (যেমন ভুল নাম/বানান)', defaultVal: 'এস.এস.সি সনদে ভুলবশত "Md. Saiful Islam"-এর পরিবর্তে "Md. Shaiful Islam" লেখা হইয়াছে' },
        { key: 'correct_text', label: 'সঠিক তথ্য (যা সংশোধন হবে)', defaultVal: '"Md. Saiful Islam" (মোঃ সাইফুল ইসলাম)' },
      ],
      render(v) {
        return `
          <h3 style="text-align:center;margin-bottom:4px;">হলফনামা (AFFIDAVIT)</h3>
          <p style="text-align:center;font-size:13px;margin-bottom:18px;"><strong>মোকাম: ${esc(v.court)}</strong></p>
          <p style="text-align:justify;line-height:1.9;">
            আমি, <strong>${esc(v.person)}</strong>, পিতা: <strong>${esc(v.father)}</strong>, ঠিকানা: ${esc(v.address)}, জাতীয় পরিচয়পত্র নং: <strong>${esc(v.nid)}</strong>, ধর্ম: ইসলাম, পেশা: ব্যবসা/চাকরি, জাতীয়তা: বাংলাদেশী — অত্র হলফনামার মাধ্যমে সজ্ঞানে ও সুস্থ মস্তিষ্কে নিম্নলিখিত মর্মে ঘোষণা করিতেছি যে:
          </p>
          <ol style="line-height:1.95;padding-left:20px;">
            <li>আমি বাংলাদেশের একজন স্থায়ী নাগরিক।</li>
            <li>আমার জাতীয় পরিচয়পত্র ও অন্যান্য কাগজপত্রে আমার সঠিক তথ্য: <strong>${esc(v.correct_text)}</strong>।</li>
            <li>দুর্ভাগ্যবশত ${esc(v.wrong_text)}।</li>
            <li>প্রকৃতপক্ষে উল্লেখিত দুইটি নাম/তথ্য একই ও অভিন্ন ব্যক্তির (আমার নিজের)। ভবিষ্যতে কোনো প্রকার আইনগত জটিলতা এড়ানোর জন্য আমার কাগজপত্রে সঠিক তথ্য <strong>${esc(v.correct_text)}</strong> হিসেবে গণ্য ও সংশোধন হওয়া আবশ্যক।</li>
          </ol>
          <p style="margin-top:14px;">উপরোক্ত বিবরণ আমার জ্ঞান ও বিশ্বাসমতে সম্পূর্ণ সত্য, ইহাতে কোনো কিছু গোপন করা হয় নাই।</p>
          <div style="display:flex;justify-content:space-between;margin-top:60px;">
            <span>তারিখ: ${todayBn()}</span>
            <span style="border-top:1px solid #1e293b;padding-top:4px;min-width:170px;text-align:center;">হলফকারীর স্বাক্ষর</span>
          </div>
        `;
      },
    },
    {
      id: 'land_bayna',
      category: 'দলিল ও চুক্তি',
      title: 'জমি বিক্রয়ের বায়না চুক্তিপত্র (খসড়া)',
      desc: 'ক্রেতা ও বিক্রেতার মধ্যে জমির বায়না ও মূল্যের শর্তাবলী খসড়া',
      fields: [
        { key: 'seller', label: 'বিক্রেতা (১ম পক্ষ)', defaultVal: 'মোঃ আবুল কাশেম, পিতা: মৃত আব্দুল মালেক' },
        { key: 'buyer', label: 'ক্রেতা (২য় পক্ষ)', defaultVal: 'মোঃ কামাল হোসেন, পিতা: মোঃ নূরুল ইসলাম' },
        { key: 'mouza_dag', label: 'মৌজা, খতিয়ান ও দাগ নং', defaultVal: 'মৌজা: বড়বাড়ী, এস.এ খতিয়ান: ৪৫, দাগ নং: ১২০' },
        { key: 'land_qty', label: 'জমির পরিমাণ', defaultVal: '৫ (পাঁচ) শতাংশ' },
        { key: 'total_price', label: 'মোট মূল্য (টাকায়)', defaultVal: '১৫,০০,০০০/- (পনের লক্ষ) টাকা' },
        { key: 'advance_paid', label: 'অগ্রিম বায়না প্রদান', defaultVal: '৩,০০,০০০/- (তিন লক্ষ) টাকা' },
        { key: 'deadline_days', label: 'সাব-কবলা রেজিস্ট্রি সময়সীমা', defaultVal: '৯০ (নব্বই) দিনের মধ্যে' },
      ],
      render(v) {
        return `
          <h2 style="text-align:center;text-decoration:underline;margin-bottom:14px;">জমি বিক্রয়ের বায়না চুক্তিপত্র</h2>
          <p style="text-align:right;font-size:13px;">তারিখ: ${todayBn()}</p>
          <p><strong>১ম পক্ষ (বিক্রেতা):</strong> ${esc(v.seller)}</p>
          <p><strong>২য় পক্ষ (ক্রেতা):</strong> ${esc(v.buyer)}</p>
          <p style="text-align:justify;line-height:1.9;">
            পরম করুণাময় আল্লাহর নাম স্মরণ করিয়া অত্র বায়না চুক্তিপত্র সম্পাদন করা গেল। তফসিল বর্ণিত <strong>${esc(v.mouza_dag)}</strong>-এর অন্তর্গত <strong>${esc(v.land_qty)}</strong> নাল/ভিটি জমি ১ম পক্ষ তাঁহার নিজ প্রয়োজনে বিক্রয়ের প্রস্তাব করিলে ২য় পক্ষ ক্রয় করিতে সম্মত হন।
          </p>
          <ol style="line-height:1.9;padding-left:20px;">
            <li><strong>মূল্য নির্ধারণ:</strong> উভয় পক্ষের সম্মতিতে উক্ত জমির মোট মূল্য <strong>${esc(v.total_price)}</strong> ধার্য করা হইল।</li>
            <li><strong>বায়না প্রদান:</strong> অদ্য সাক্ষীগণের উপস্থিতিতে ২য় পক্ষ ১ম পক্ষকে নগদ/ব্যাংকের মাধ্যমে <strong>${esc(v.advance_paid)}</strong> বায়না বাবদ প্রদান করিলেন।</li>
            <li><strong>রেজিস্ট্রি মেয়াদ:</strong> অবশিষ্ট টাকা পরিশোধ সাপেক্ষে আগামী <strong>${esc(v.deadline_days)}</strong> ১ম পক্ষ ২য় পক্ষের নামে সাব-কবলা দলিল রেজিস্ট্রি করিয়া দিতে বাধ্য থাকিবেন।</li>
            <li><strong>মালিকানা নিশ্চয়তা:</strong> উক্ত জমি নিষ্কণ্টক ও দায়মুক্ত রহিয়াছে বলিয়া ১ম পক্ষ অঙ্গীকার করিলেন।</li>
          </ol>
          <div style="display:flex;justify-content:space-between;margin-top:55px;font-size:13px;">
            <span style="border-top:1px solid #1e293b;padding-top:4px;min-width:150px;text-align:center;">১ম পক্ষের স্বাক্ষর</span>
            <span style="border-top:1px solid #1e293b;padding-top:4px;min-width:150px;text-align:center;">২য় পক্ষের স্বাক্ষর</span>
          </div>
          <p style="margin-top:24px;font-size:12px;"><strong>সাক্ষীগণের স্বাক্ষর:</strong> ১. _______________________ &nbsp;&nbsp; ২. _______________________</p>
        `;
      },
    },
    {
      id: 'shop_rent',
      category: 'দলিল ও চুক্তি',
      title: 'দোকান / বাসা ভাড়ার চুক্তিপত্র',
      desc: 'মালিক ও ভাড়াটিয়ার ভাড়া, জামানত ও মেয়াদের স্ট্যান্ডার্ড চুক্তি',
      fields: [
        { key: 'landlord', label: 'মালিকের নাম ও পিতা', defaultVal: 'আলহাজ্ব মোঃ শফিকুল ইসলাম' },
        { key: 'tenant', label: 'ভাড়াটিয়ার নাম ও NID', defaultVal: 'মোঃ মাহবুবুর রহমান (NID: ১৯৯০১২৩৪৫৬)' },
        { key: 'property', label: 'দোকান/ফ্ল্যাটের ঠিকানা', defaultVal: 'হোল্ডিং-২৪, প্রধান সড়ক, নিউ মার্কেট' },
        { key: 'monthly_rent', label: 'মাসিক ভাড়া', defaultVal: '১২,০০০/- টাকা' },
        { key: 'advance', label: 'অগ্রিম জামানত (Security)', defaultVal: '১,০০,০০০/- (এক লক্ষ) টাকা' },
        { key: 'duration', label: 'চুক্তির মেয়াদ', defaultVal: '৩ (তিন) বছর' },
      ],
      render(v) {
        return `
          <h2 style="text-align:center;text-decoration:underline;margin-bottom:14px;">দোকান / বাসা ভাড়ার চুক্তিপত্র</h2>
          <p style="text-align:right;font-size:13px;">তারিখ: ${todayBn()}</p>
          <p><strong>১ম পক্ষ (মালিক):</strong> ${esc(v.landlord)}</p>
          <p><strong>২য় পক্ষ (ভাড়াটিয়া):</strong> ${esc(v.tenant)}</p>
          <p style="text-align:justify;line-height:1.9;">
            ১ম পক্ষের মালিকানাধীন <strong>${esc(v.property)}</strong> অবস্থিত দোকান/ফ্ল্যাটটি ২য় পক্ষকে নিম্নলিখিত শর্তাবলী সাপেক্ষে ভাড়া প্রদান করা হইল:
          </p>
          <ol style="line-height:1.9;padding-left:20px;">
            <li>মাসিক ভাড়া <strong>${esc(v.monthly_rent)}</strong> নির্ধারিত হইল, যাহা প্রতি ইংরেজি মাসের ৫ তারিখের মধ্যে পরিশোধযোগ্য।</li>
            <li>২য় পক্ষ জামানত বাবদ <strong>${esc(v.advance)}</strong> প্রদান করিয়াছেন, যাহা মেয়াদ শেষে ঘর বুঝাইয়া দিলে ফেরতযোগ্য।</li>
            <li>অত্র চুক্তির মেয়াদ <strong>${esc(v.duration)}</strong> বলবৎ থাকিবে এবং উভয় পক্ষের সম্মতিতে নবায়নযোগ্য।</li>
            <li>বিদ্যুৎ ও পানি বিল ২য় পক্ষ মিটার অনুযায়ী আলাদাভাবে পরিশোধ করিবেন এবং সাব-লেট ভাড়া দেওয়া যাইবে না।</li>
            <li>বাসা/দোকান ছাড়িতে চাইলে উভয় পক্ষকে কমপক্ষে ২ (দুই) মাস পূর্বে লিখিত নোটিশ দিতে হইবে।</li>
          </ol>
          <div style="display:flex;justify-content:space-between;margin-top:55px;font-size:13px;">
            <span style="border-top:1px solid #1e293b;padding-top:4px;min-width:150px;text-align:center;">১ম পক্ষ (মালিক)</span>
            <span style="border-top:1px solid #1e293b;padding-top:4px;min-width:150px;text-align:center;">২য় পক্ষ (ভাড়াটিয়া)</span>
          </div>
        `;
      },
    },
    {
      id: 'school_leave',
      category: 'আবেদনপত্র',
      title: 'ছুটির দরখাস্ত (বিদ্যালয় / অফিস)',
      desc: 'শারীরিক অসুস্থতা বা জরুরি প্রয়োজনে ছুটির আবেদন',
      fields: [
        { key: 'authority', label: 'যাঁর বরাবর (প্রধান শিক্ষক / ম্যানেজার)', defaultVal: 'প্রধান শিক্ষক / মহাব্যবস্থাপক' },
        { key: 'inst', label: 'প্রতিষ্ঠান / বিদ্যালয়ের নাম', defaultVal: 'আদর্শ উচ্চ বিদ্যালয় / আলফা কর্পোরেশন' },
        { key: 'addr', label: 'ঠিকানা', defaultVal: 'ঢাকা - ১২০০' },
        { key: 'applicant', label: 'আবেদনকারীর নাম', defaultVal: 'মোঃ তৌহিদুল ইসলাম' },
        { key: 'role', label: 'শ্রেণি ও রোল / পদবী', defaultVal: 'দশম শ্রেণি, রোল: ১২ / অফিস সহকারী' },
        { key: 'days', label: 'ছুটির দিন সংখ্যা ও কারণ', defaultVal: '৩ (তিন) দিনের — তীব্র জ্বর ও শারীরিক অসুস্থতাজনিত কারণে' },
      ],
      render(v) {
        return `
          <p>তারিখ: ${todayBn()}</p>
          <p>বরাবর,<br/><strong>${esc(v.authority)}</strong>,<br/>${esc(v.inst)},<br/>${esc(v.addr)}।</p>
          <p><strong>বিষয়: ${esc(v.days)} ছুটির জন্য আবেদন।</strong></p>
          <p>জনাব/মহোদয়,</p>
          <p style="text-align:justify;line-height:1.95;">
            যথাবিহিত সম্মান প্রদর্শনপূর্বক বিনীত নিবেদন এই যে, আমি আপনার প্রতিষ্ঠানের একজন নিয়মিত শিক্ষার্থী/কর্মী। হঠাৎ ${esc(v.days)} কারণে আমার পক্ষে উপস্থিত থাকা সম্ভব হয় নাই। বর্তমানে আমি সুস্থ হয়ে পুনরায় উপস্থিত হয়েছি।
          </p>
          <p>অতএব, বিনীত প্রার্থনা এই যে, দয়া করে আমাকে উক্ত ছুটির মঞ্জুরি দানে আপনার সদয় মর্জি হয়।</p>
          <p style="margin-top:26px;">বিনীত নিবেদক,<br/><strong>${esc(v.applicant)}</strong><br/>${esc(v.role)}</p>
        `;
      },
    },
    {
      id: 'job_cover',
      category: 'আবেদনপত্র',
      title: 'চাকরির আবেদনপত্র (বাংলা ফরম্যাট)',
      desc: 'সরকারি/বেসরকারি প্রতিষ্ঠানে চাকরির আবেদনপত্র',
      fields: [
        { key: 'authority', label: 'নিয়োগকারী কর্তৃপক্ষ', defaultVal: 'ব্যবস্থাপনা পরিচালক / নিয়োগ বোর্ড' },
        { key: 'company', label: 'প্রতিষ্ঠানের নাম', defaultVal: 'সোনালী ট্রেডিং লিমিটেড' },
        { key: 'post', label: 'পদের নাম', defaultVal: 'কম্পিউটার অপারেটর / অফিস সহকারী' },
        { key: 'source_date', label: 'বিজ্ঞপ্তির সূত্র ও তারিখ', defaultVal: 'দৈনিক প্রথম আলো — ০১/১২/২০২৬' },
        { key: 'name', label: 'আবেদনকারীর নাম', defaultVal: 'মোঃ নাঈম হাসান' },
        { key: 'mobile', label: 'মোবাইল নম্বর', defaultVal: '০১৮XXXXXXXX' },
      ],
      render(v) {
        return `
          <p>তারিখ: ${todayBn()}</p>
          <p>বরাবর,<br/><strong>${esc(v.authority)}</strong>,<br/>${esc(v.company)}।</p>
          <p><strong>বিষয়: "${esc(v.post)}" পদে নিয়োগের জন্য আবেদন।</strong></p>
          <p>মহোদয়,</p>
          <p style="text-align:justify;line-height:1.95;">
            বিনীত নিবেদন এই যে, গত ${esc(v.source_date)} তারিখে প্রকাশিত নিয়োগ বিজ্ঞপ্তির মাধ্যমে জানতে পারলাম আপনার প্রতিষ্ঠানে "${esc(v.post)}" পদে জনবল নিয়োগ করা হবে। আমি উক্ত পদের একজন যোগ্য প্রার্থী হিসেবে আমার পূর্ণাঙ্গ জীবনবৃত্তান্ত ও প্রয়োজনীয় কাগজপত্র সংযুক্ত করলাম।
          </p>
          <p><strong>সংযুক্তি:</strong> ১) পূর্ণাঙ্গ CV, ২) শিক্ষাগত সনদের কপি, ৩) NID ও ২ কপি পাসপোর্ট সাইজ ছবি।</p>
          <p>অতএব, আমাকে উক্ত পদে নিয়োগ পরীক্ষায় অংশগ্রহণের সুযোগ দানের জন্য বিনীত অনুরোধ জানাচ্ছি।</p>
          <p style="margin-top:26px;">বিনীত,<br/><strong>${esc(v.name)}</strong><br/>মোবাইল: ${esc(v.mobile)}</p>
        `;
      },
    },
    {
      id: 'cash_memo',
      category: 'হলফনামা ও রশিদ',
      title: 'দোকানের কোটেশন / বিল রশিদ',
      desc: 'কম্পিউটার শপ, প্রিন্টিং বা পণ্য সরবরাহের বিল ও কোটেশন',
      fields: [
        { key: 'shop', label: 'দোকান / প্রতিষ্ঠানের নাম', defaultVal: 'ডিজিটাল ফটো স্টুডিও অ্যান্ড কম্পিউটার্স' },
        { key: 'shop_phone', label: 'দোকানের মোবাইল', defaultVal: '০১৭XXXXXXXX' },
        { key: 'client', label: 'ক্রেতার নাম ও ঠিকানা', defaultVal: 'মোঃ আরিফ হোসেন, বাজার রোড' },
        { key: 'item1', label: 'বিবরণ ১ ও মূল্য', defaultVal: 'পাসপোর্ট ছবি ও প্রিন্ট (১২ কপি) — ১২০/-' },
        { key: 'item2', label: 'বিবরণ ২ ও মূল্য', defaultVal: 'ডকুমেন্ট কম্পোজ ও লেমিনেশন — ১৫০/-' },
        { key: 'total', label: 'সর্বমোট বিল (টাকায়)', defaultVal: '২৭০/- (দুইশত সত্তর টাকা মাত্র)' },
      ],
      render(v) {
        return `
          <div style="text-align:center;border-bottom:2px solid #0f172a;padding-bottom:8px;margin-bottom:14px;">
            <h2 style="margin:0;font-size:20px;">${esc(v.shop)}</h2>
            <p style="margin:2px 0;font-size:12px;">মোবাইল: ${esc(v.shop_phone)}</p>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:12px;">
            <span><strong>ক্রেতা:</strong> ${esc(v.client)}</span>
            <span><strong>তারিখ:</strong> ${todayBn()}</span>
          </div>
          <table>
            <thead><tr><th style="width:12%">ক্রমিক</th><th>বিবরণ ও পরিমাণ / মূল্য</th></tr></thead>
            <tbody>
              <tr><td>১</td><td>${esc(v.item1)}</td></tr>
              <tr><td>২</td><td>${esc(v.item2)}</td></tr>
              <tr><td colspan="2" style="text-align:right;font-weight:bold;">সর্বমোট: ${esc(v.total)}</td></tr>
            </tbody>
          </table>
          <div style="display:flex;justify-content:space-between;margin-top:60px;font-size:12px;">
            <span style="border-top:1px solid #334155;padding-top:4px;min-width:130px;text-align:center;">ক্রেতার স্বাক্ষর</span>
            <span style="border-top:1px solid #334155;padding-top:4px;min-width:130px;text-align:center;">বিক্রেতার স্বাক্ষর</span>
          </div>
        `;
      },
    },
  ];

  const tplState = {
    activeId: 'cv_modern',
    activeCategory: 'সব',
    photoDataUrl: '',
  };

  function initTemplatesStudio() {
    const listEl = document.getElementById('tpl-list');
    const formEl = document.getElementById('tpl-form-fields');
    const previewEl = document.getElementById('tpl-preview-sheet');
    if (!listEl || !formEl || !previewEl) return;

    document.querySelectorAll('[data-tpl-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tplState.activeCategory = btn.getAttribute('data-tpl-cat') || 'সব';
        document.querySelectorAll('[data-tpl-cat]').forEach((b) => {
          b.classList.remove('bg-brand-600', 'text-white', 'border-brand-600');
          b.classList.add('bg-slate-100', 'text-slate-700', 'border-slate-200');
        });
        btn.classList.remove('bg-slate-100', 'text-slate-700', 'border-slate-200');
        btn.classList.add('bg-brand-600', 'text-white', 'border-brand-600');
        renderTemplateList();
      });
    });

    document.getElementById('tpl-generate-btn')?.addEventListener('click', generatePreview);
    document.getElementById('tpl-print-btn')?.addEventListener('click', printTemplate);
    document.getElementById('tpl-word-btn')?.addEventListener('click', downloadTemplateWord);
    document.getElementById('tpl-send-compose-btn')?.addEventListener('click', sendToComposer);

    renderTemplateList();
    selectTemplate(tplState.activeId);
  }

  function renderTemplateList() {
    const listEl = document.getElementById('tpl-list');
    if (!listEl) return;
    listEl.innerHTML = '';

    const items = TEMPLATES.filter(
      (t) => tplState.activeCategory === 'সব' || t.category === tplState.activeCategory
    );

    items.forEach((t) => {
      const active = t.id === tplState.activeId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `w-full text-left p-3 rounded-2xl border transition cursor-pointer ${
        active
          ? 'bg-indigo-50 border-indigo-400 shadow-xs'
          : 'bg-white border-slate-200 hover:border-brand-300 hover:bg-slate-50'
      }`;
      btn.innerHTML = `
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-extrabold text-slate-900">${esc(t.title)}</span>
          <span class="px-2 py-0.5 rounded-full text-[9px] font-bold bg-slate-100 text-slate-600 flex-shrink-0">${esc(t.category)}</span>
        </div>
        <p class="text-[11px] text-slate-500 mt-1 leading-snug">${esc(t.desc)}</p>
      `;
      btn.addEventListener('click', () => selectTemplate(t.id));
      listEl.appendChild(btn);
    });
  }

  function selectTemplate(id) {
    tplState.activeId = id;
    renderTemplateList();

    const tpl = TEMPLATES.find((t) => t.id === id);
    const formEl = document.getElementById('tpl-form-fields');
    const titleEl = document.getElementById('tpl-active-title');
    if (!tpl || !formEl) return;

    if (titleEl) titleEl.textContent = tpl.title;
    formEl.innerHTML = '';

    if (tpl.hasPhoto) {
      const photoBox = document.createElement('div');
      photoBox.className = 'p-3 rounded-2xl bg-indigo-50/60 border border-indigo-200 flex items-center justify-between gap-3';
      photoBox.innerHTML = `
        <div class="text-xs">
          <p class="font-bold text-indigo-900">পাসপোর্ট ছবি (ঐচ্ছিক)</p>
          <p class="text-[11px] text-indigo-700">CV-এর ডান কোণায় বসবে</p>
        </div>
        <label class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer">
          <input type="file" id="tpl-cv-photo-input" accept="image/*" class="hidden" />
          <span>+ ছবি দিন</span>
        </label>
      `;
      formEl.appendChild(photoBox);
      photoBox.querySelector('#tpl-cv-photo-input').addEventListener('change', (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = (evt) => {
          tplState.photoDataUrl = evt.target.result;
          generatePreview();
        };
        r.readAsDataURL(f);
      });
    }

    tpl.fields.forEach((f) => {
      const wrap = document.createElement('label');
      wrap.className = 'block space-y-1 text-xs';
      const labelSpan = `<span class="font-bold text-slate-700">${esc(f.label)}</span>`;
      if (f.type === 'textarea') {
        wrap.innerHTML = `${labelSpan}<textarea data-tpl-field="${esc(f.key)}" rows="2" class="w-full p-2.5 rounded-xl border border-slate-300 focus:border-brand-500 outline-none text-xs bg-slate-50 focus:bg-white">${esc(f.defaultVal || '')}</textarea>`;
      } else {
        wrap.innerHTML = `${labelSpan}<input type="text" data-tpl-field="${esc(f.key)}" value="${esc(f.defaultVal || '')}" placeholder="${esc(f.placeholder || '')}" class="w-full p-2.5 rounded-xl border border-slate-300 focus:border-brand-500 outline-none text-xs bg-slate-50 focus:bg-white" />`;
      }
      wrap.querySelector('[data-tpl-field]').addEventListener('input', generatePreview);
      formEl.appendChild(wrap);
    });

    generatePreview();
  }

  function generatePreview() {
    const tpl = TEMPLATES.find((t) => t.id === tplState.activeId);
    const previewEl = document.getElementById('tpl-preview-sheet');
    if (!tpl || !previewEl) return;

    const vals = {};
    document.querySelectorAll('[data-tpl-field]').forEach((el) => {
      vals[el.getAttribute('data-tpl-field')] = el.value;
    });
    previewEl.innerHTML = tpl.render(vals, tplState.photoDataUrl);
  }

  function printTemplate() {
    const previewEl = document.getElementById('tpl-preview-sheet');
    const container = document.getElementById('print-sheet-container');
    if (!previewEl || !container) return;

    document.body.classList.remove('printing-compose');
    container.innerHTML = `<div class="a4-sheet-paper" style="padding:14mm 18mm;font-size:14px;line-height:1.75;color:#000;">${previewEl.innerHTML}</div>`;
    window.studioStats?.record('templates', 1);
    setTimeout(() => window.print(), 150);
  }

  function downloadTemplateWord() {
    const previewEl = document.getElementById('tpl-preview-sheet');
    const tpl = TEMPLATES.find((t) => t.id === tplState.activeId);
    if (!previewEl) return;

    const title = tpl ? tpl.title : 'Ready_Document';
    const docHtml = `<!DOCTYPE html><html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font-family:'SolaimanLipi','Kalpurush',Arial,sans-serif;font-size:13pt;line-height:1.6;}table{border-collapse:collapse;width:100%;}th,td{border:1px solid #666;padding:6px 8px;text-align:left;}</style></head><body>${previewEl.innerHTML}</body></html>`;
    const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tpl ? tpl.id : 'document'}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    window.studioStats?.record('templates', 1);
    window.showStudioToast?.('Word (.doc) ডাউনলোড হয়েছে', 'MS Word বা LibreOffice-এ খুলতে পারবেন।', 'success');
  }

  function sendToComposer() {
    const previewEl = document.getElementById('tpl-preview-sheet');
    const composeSheet = document.getElementById('compose-printable-sheet');
    if (!previewEl || !composeSheet) return;
    composeSheet.innerHTML = previewEl.innerHTML;
    window.studioNav?.go('compose');
    window.showStudioToast?.('কম্পোজ এডিটরে পাঠানো হয়েছে', 'এখন চাইলে SutonnyMJ (বিজয়) ফন্টে রূপান্তর বা এডিট করতে পারেন।', 'info');
  }

  document.addEventListener('DOMContentLoaded', initTemplatesStudio);

  window.templatesStudio = {
    openTemplate(id) {
      window.studioNav?.go('templates');
      if (id) selectTemplate(id);
    },
  };
})();
