"use strict";
function homeIllustration(i, name, extra) {
  return (
    '<div class="nightPicture" style="--scene:' +
    artURL("academyPic" + Math.floor(i / 2)) +
    ";--side:" +
    (i % 2 ? "100%" : "0%") +
    '"><div><small>' +
    extra +
    "</small><b>" +
    name +
    "</b></div></div>"
  );
}
function schoolLink() {
  return row(
    "<b>桃溪家塾</b><br><small>" + schoolStatus() + "</small>",
    btn(
      "入屋",
      "houseSchool()",
      !!(p.r.homePupil && p.r.homePart === 3 && studyTime()),
    ),
  );
}
function scoreStrip(s) {
  return (
    '<div class="classScores">' +
    schoolSubjects
      .map(
        ([name, color], i) =>
          '<span style="--tone:' +
          color +
          '">' +
          name +
          " <b>" +
          s[i] +
          "</b></span>",
      )
      .join("") +
    "</div>"
  );
}
function familyEligibility(j) {
  const job = alumniJobs[j];
  return (
    schoolSubjects[job[1]][0] +
    " 12" +
    (job[1] === job[2] ? "" : " · " + schoolSubjects[job[2]][0] + " 10")
  );
}
function familyOrigin(q) {
  return q ? "同" + allies[q - 1][0] + "一齊養育" : "桃溪村收養";
}
function houseSchool() {
  const r = p.r,
    i = r.homePupil - 1,
    j = r.homeYear;
  today();
  familyBank();
  let title = "桃溪家塾",
    buttons = btn("別院", "estatePanel()") + btn("家人", "familyAlbum()"),
    s = "";
  if (i < 0) {
    s = homeIllustration(
      r.homeDegree === 6 ? 5 : 0,
      "桃溪家塾",
      "成年 " + r.homeDegree + "/6　·　家人回禮 " + r.homeScored + " 次",
    );
    if (!r.house)
      s += row(
        "<b>修繕一次別院就可以迎接家人。</b><br><small>先準備 3,500 銅錢、4 晶礦同 2 貢獻。採礦亦有貢獻。</small>",
        btn("修繕", "estatePanel()", true),
      );
    if (r.homeDegree < 6)
      s +=
        "<p>揀個乳名，完成三件迎新準備。可以收養，成親後亦可以同伴侶一齊迎接新生兒。家人會陪你返屋企，解除婚約亦會保留養育進度。</p>";
    s += nursery
      .map(([name, txt], a) => {
        if (r.homeClass[a]) return familyFace(a);
        return row(
          "<b>" + name + "</b><br><small>" + txt + "</small>",
          btn("揀乳名", "homeEntry(" + a + ")", !!r.house, !r.house),
        );
      })
      .join("");
    buttons += btn("情緣", "partnerPanel()");
  } else if (r.homePart < 3) {
    const [k, t, n] = homeCare[r.homePart],
      done = r.homePaid >= n;
    s =
      homeIllustration(0, nursery[i][0], familyOrigin(r.homeUnion)) +
      "<p>" +
      homeCare[r.homePart][3] +
      "</p>" +
      homeCare
        .map(([goal, task, num], idx) =>
          row(
            idx +
              1 +
              " · " +
              goal +
              "<br><small>" +
              objectives[task] +
              " × " +
              num +
              "</small>",
            idx < r.homePart
              ? "完成"
              : idx > r.homePart
                ? "未開始"
                : r.homePaid + " / " + num,
          ),
        )
        .join("") +
      "<p>安頓好之後有金瘡藥 12 粒、寶石 8 粒。做任務期間可以放心轉去做其他事。</p>";
    buttons += btn(
      done
        ? r.homePart === 2
          ? "接返屋企"
          : "完成準備"
        : "去" + objectives[t],
      done
        ? "homeMilestone(" + r.homePart + ")"
        : t === "cart"
          ? "camp(1)"
          : "seek('" + t + "')",
      true,
    );
  } else if (j === 18) {
    s =
      homeIllustration(
        5,
        nursery[i][0] + " · 成年禮",
        "十八年　·　" + familyOrigin(r.homeUnion),
      ) +
      scoreStrip(r.homeScore) +
      "<p>揀好一門手藝，就會升 15 級、獲得寶石 20、月華 6、百鍊令 60。之後可以每日幫手做一件事，收一份回禮。</p>" +
      alumniJobs
        .map((job, z) =>
          row(
            "<b>" +
              job[0] +
              "</b>　·　" +
              familyEligibility(z) +
              "<br><small>" +
              job[5] +
              "　·　" +
              job[6] +
              " ×" +
              job[7] +
              "</small>",
            btn(
              "立志",
              "graduateHome(" + i + "," + z + ")",
              homeQualified(z),
              !homeQualified(z),
            ),
          ),
        )
        .join("");
    buttons += btn("重溫", "classHistory(" + i + ")");
  } else {
    const [subject, story, ...choices] = upbringing[j],
      interest = preferredTopic(i, j);
    const points = studyTime(),
      wait = Math.ceil(
        (j + 1) * 240 - (r.minutes * 60 - r.homeStartSecond + r.homeBonusSec),
      );
    title = nursery[i][0] + " · " + (j + 1) + " 歲";
    s =
      homeIllustration(
        Math.floor(j / 3),
        subject,
        familyOrigin(r.homeUnion) + "　·　" + (j + 1) + " / 18",
      ) +
      scoreStrip(r.homeScore) +
      '<p class="nightStory">' +
      story +
      '</p><div class="childChoices">' +
      choices
        .map(
          (txt, n) =>
            '<button onclick="teachAtHome(' +
            j +
            "," +
            n +
            ')" style="--tone:' +
            schoolSubjects[n][1] +
            '" ' +
            (points ? "" : "disabled") +
            "><span>" +
            txt +
            "</span><b>" +
            schoolSubjects[n][0] +
            " +" +
            (n === interest ? 3 : 2) +
            "</b></button>",
        )
        .join("") +
      "</div>" +
      row(
        "今次興趣 · " +
          schoolSubjects[interest][0] +
          " +1<br><small>揀一個活動加 2，連興趣合共 3 點。</small>",
        points ? "可上 " + points + " 課" : "尚餘 " + clocks(Math.max(0, wait)),
      ) +
      "<p>每玩四分鐘就可以陪佢成長一年，最多一次儲齊十八課。做家族獎金活動，每次額外快一分鐘。成年後有六種出路。</p>";
    buttons =
      btn("家人", "familyAlbum()") +
      btn("睇出路", "homeCareers()") +
      btn("家族活動", "kinTreasury()", !points);
  }
  modal("houseSchool", title, s, buttons);
}
function homeEntry(i) {
  const r = p.r;
  if (!r.house || !nursery[i] || r.homePupil || r.homeClass[i]) return;
  const pair = !!(r.marriage && r.partner);
  let body =
    homeIllustration(0, nursery[i][0], "迎接新家人") +
    "<p>" +
    nursery[i][1] +
    "</p>" +
    "<p>由準備搖籃到十八歲成年，每一歲都有一個小故事同一個選擇。要等到成年禮之後，先可以迎接下一位家人。養育同收養有相同嘅成長選擇。</p>";
  if (pair)
    body += row(
      "同" + allies[r.partner - 1][0] + "組織家庭",
      btn("迎接新生兒", "startFamily(" + i + ",true)", true),
    );
  else
    body += row(
      "可以自己收養，或者先去江湖情緣成親。",
      btn("江湖情緣", "partnerPanel()"),
    );
  modal(
    "homeEntry",
    "迎接家人",
    body,
    btn("再揀", "houseSchool()") +
      btn("收養", "startFamily(" + i + ",false)", true),
  );
}
function homeCareers() {
  let s =
    scoreStrip(p.r.homeScore) +
    "<p>每一歲揀一樣活動。興趣點會跟住年紀變，成年後總有最少一種出路可以選擇。</p>";
  s += alumniJobs
    .map((j, z) =>
      row(
        "<b>" +
          j[0] +
          "</b> · " +
          familyEligibility(z) +
          "<br><small>" +
          objectives[j[3]] +
          " ×" +
          j[4] +
          "　回禮 " +
          j[6] +
          " ×" +
          j[7] +
          "</small>",
        homeQualified(z) ? "已夠分" : "努力中",
      ),
    )
    .join("");
  modal(
    "careers",
    "十八歲嘅出路",
    s,
    btn("家庭相簿", "familyAlbum()") + btn("家塾", "houseSchool()", true),
  );
}

function alumniArt(i) {
  return atlasSprite("alumni0", i, "homeFace");
}
function familyFace(i) {
  const r = p.r,
    job = alumniJobs[r.homeClass[i] - 1];
  const status =
    r.homeSent[i] === r.day
      ? "今日已領"
      : r.homeProgress[i] >= job[4]
        ? "可收回禮"
        : job[5];
  return row(
    '<div class="goodRow">' +
      alumniArt(i) +
      "<div><b>" +
      nursery[i][0] +
      "　·　" +
      job[0] +
      "</b><br><small>" +
      status +
      "</small></div></div>",
    btn("家書", "familyAlbum(" + i + ")", status === "可收回禮"),
  );
}
function familyAlbum(i = -1) {
  today();
  familyBank();
  const r = p.r;
  let s,
    buttons = btn("家塾", "houseSchool()");
  if (i >= 0 && r.homeClass[i]) {
    const job = alumniJobs[r.homeClass[i] - 1],
      complete = r.homeSent[i] === r.day,
      done = job[4] <= r.homeProgress[i];
    s =
      '<div class="alumniBox">' +
      alumniArt(i) +
      "<div><small>" +
      familyOrigin(r.homeKind[i]) +
      "</small><h3>" +
      nursery[i][0] +
      "　·　" +
      job[0] +
      "</h3><p>" +
      job[9] +
      "</p></div></div>" +
      scoreStrip(r.homeStudy.slice(i * 3, i * 3 + 3)) +
      row(
        "<b>家書 · " +
          job[5] +
          "</b><br><small>" +
          objectives[job[3]] +
          "　" +
          r.homeProgress[i] +
          " / " +
          job[4] +
          "</small>",
        btn(
          complete ? "已領" : done ? "收禮" : "起行",
          done ? "familyReturn(" + i + ")" : pathAction(job[3]),
          true,
          complete,
        ),
      ) +
      "<p>今日回禮　·　" +
      job[6] +
      " × " +
      job[7] +
      "、元寶 12、家族貢獻 5。每日可以領取一次。</p>";
    buttons =
      btn("家人", "familyAlbum()") +
      btn("成長錄", "classHistory(" + i + ")") +
      buttons;
  } else {
    s =
      "<p>每位成年家人有自己嘅每日心願。一齊做事有回禮，完成之前嘅記憶都可以重溫。</p>";
    if (r.homePupil)
      s += row(
        schoolStatus(),
        btn(
          "成長錄",
          "classHistory(" + (r.homePupil - 1) + ")",
          false,
          !r.homeYear,
        ),
      );
    s +=
      r.homeClass.map((j, n) => (j ? familyFace(n) : "")).join("") ||
      "<p>家人未成年，繼續返家塾陪伴成長。</p>";
    buttons +=
      btn("睇出路", "homeCareers()") + btn("桃溪別院", "estatePanel()");
  }
  modal("familyAlbum", "家庭相簿", s, buttons);
}
function classHistory(i) {
  const r = p.r,
    active = r.homePupil === i + 1;
  if (!nursery[i] || (!r.homeClass[i] && !active)) return;
  const n = active ? r.homeYear : 18;
  let h = r.homeHistory[i];
  let s = homeIllustration(
    Math.max(0, Math.floor((n - 1) / 3)),
    nursery[i][0] + " · 成長錄",
    familyOrigin(active ? r.homeUnion : r.homeKind[i]),
  );
  for (let j = 0; j < n; j++) {
    const q = active ? r.homeTrail[j] - 1 : Math.floor(h / 3 ** (17 - j)) % 3,
      story = upbringing[j];
    s += row(
      "<b>" +
        (j + 1) +
        " 歲　·　" +
        story[0] +
        "</b><br><small>" +
        story[q + 2] +
        "</small>",
      schoolSubjects[q]?.[0] || "",
    );
  }
  modal(
    "classHistory",
    "成長紀事",
    s,
    btn("家庭相簿", "familyAlbum(" + i + ")") +
      btn("家塾", "houseSchool()", true),
  );
}
function kinPayroll(r = p.r) {
  return row(
    "<b>家族獎金</b>　·　今週 " +
      num(r.homeDeeds) +
      " 功<br><small>" +
      (r.homeWealth[0]
        ? "待領銅錢 " +
          num(r.homeWealth[0]) +
          "、元寶 " +
          r.homeWealth[1] +
          "、軍餉 " +
          r.homeWealth[2]
        : "家族鏢、奪城、龍舟同聯賽都計功") +
      "</small>",
    btn("族庫", "kinTreasury()", !!r.homeWealth[0]),
  );
}
function kinTreasury() {
  today();
  familyBank();
  const r = p.r,
    paid = r.homeWealth;
  let body =
    moneyLine() +
    (!r.guild
      ? row(
          "創立炎武堂之後，參加活動就會有家族功。",
          btn("去創立", "worldPanel('guild')", true),
        )
      : "") +
    row(
      "待領銅錢 " +
        num(paid[0]) +
        "　元寶 " +
        num(paid[1]) +
        "　軍餉 " +
        num(paid[2]),
      btn("全部領取", "claimFamilyBonus()", true, !paid[0]),
    ) +
    "<h3>今週 " +
    num(r.homeDeeds) +
    " 功　·　星期一重新計算</h3>" +
    familyPay
      .map(([cap, a, b, c]) =>
        row(
          cap + " 功　·　銅錢 " + num(a) + "　元寶 " + b + "　軍餉 " + c,
          cap <= r.homeDeeds ? "已入庫" : "差 " + (cap - r.homeDeeds) + " 功",
        ),
      )
      .join("") +
    "<p>達標即刻計入族庫，未領嘅獎金可以跨週累積。角色加入幫會或者離開幫會都唔會扣減。</p>" +
    "<h3>出力記功</h3>" +
    Object.entries(familyContrib)
      .map(([k, n]) =>
        row(
          objectives[k] + "　·　" + n + " 功",
          btn("出發", k === "feast" ? "kitchenPanel()" : pathAction(k)),
        ),
      )
      .join("");
  modal(
    "kinTreasury",
    "家族獎金",
    body,
    btn("家塾", "houseSchool()") +
      btn("家族", "worldPanel('guild')") +
      btn("商城", "mall()", true),
  );
}
