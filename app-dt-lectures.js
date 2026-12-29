/**
 * Final DT regular batch — 185 lectures (~265h). Compact schedule embedded.
 */
(function(){
  var FLAG = "ca-final-dt-lectures-v1";
  var loading = false;
  var RAW = "1|Day-1 Part-1|Basics|6469\n2|Day-1 Part-2|Basics|3631\n3|Day-2 Part-1|Basics|5040\n4|Day-2 Part-2|Basics|4653\n5|Day-3 Part-1|Basics|4969\n6|Day-3 Part-2|Basics|4962\n7|Day-4 Part-1|Basics & Tax Rates|5444\n8|Day-4 Part-2|Basics & Tax Rates|4883\n9|Day-5 Part-1|Agriculture Income And Tax Rate|5651\n10|Day-5 Part-2|Agriculture Income And Tax Rate|4387\n11|Day-6 Part-1|House Property and Exempt Income|5803\n12|Day-6 Part-2|House Property and Exempt Income|3740\n13|Day-7 Part-1|Capital Gains|4548\n14|Day-7 Part-2|Capital Gains|5043\n15|Day-8 Part-1|Capital Gains|5571\n16|Day-8 Part-2|Capital Gains|4487\n17|Day-9 Part-1|Capital Gains|5870\n18|Day-9 Part-2|Capital Gains|4022\n19|Day-10 Part-1|Capital Gains|6403\n20|Day-10 Part-2|Capital Gains|3651\n21|Day-11 Part-1|Capital Gains|4971\n22|Day-11 Part-2|Capital Gains|5300\n23|Day-12 Part-1|Capital Gains|5571\n24|Day-12 Part-2|Capital Gains|4550\n25|Day-13 Part-1|Capital Gains|5079\n26|Day-13 Part-2|Capital Gains|4918\n27|Day-14 Part-1|Capital Gains|5264\n28|Day-14 Part-2|Capital Gains|4948\n29|Day-15 Part-1|Capital Gains|6591\n30|Day-15 Part-2|Capital Gains|3272\n31|Day-16 Part-1|Capital Gains|4700\n32|Day-16 Part-2|Capital Gains|5520\n33|Day-17 Part-1|Capital Gains|5892\n34|Day-17 Part-2|Capital Gains|4253\n35|Day-18 Part-1|IFOS|5102\n36|Day-18 Part-2|IFOS|4945\n37|Day-19 Part-1|IFOS|5258\n38|Day-19 Part-2|IFOS|4783\n39|Day-20 Part-1|IFOS|5218\n40|Day-20 Part-2|IFOS|4314\n41|Day-21 Part-1|IFOS|6016\n42|Day-21 Part-2|IFOS|3631\n43|Day-22 Part-1|IFOS|5297\n44|Day-22 Part-2|IFOS|4314\n45|Day-23 Part-1|PGBP|5357\n46|Day-23 Part-2|PGBP|4701\n47|Day-24 Part-1|PGBP|4911\n48|Day-24 Part-2|PGBP|4596\n49|Day-25 Part-1|PGBP|5561\n50|Day-25 Part-2|PGBP|4077\n51|Day-26 Part-1|PGBP|5969\n52|Day-26 Part-2|PGBP|3850\n53|Day-27 Part-1|PGBP|5115\n54|Day-27 Part-2|PGBP|4064\n55|Day-28 Part-1|PGBP|6253\n56|Day-28 Part-2|PGBP|3835\n57|Day-29 Part-1|PGBP|5494\n58|Day-29 Part-2|PGBP|3876\n59|Day-30 Part-1|PGBP|5672\n60|Day-30 Part-2|PGBP|4076\n61|Day-31 Part-1|PGBP|4752\n62|Day-31 Part-2|PGBP|6694\n63|Day-32 Part-1|PGBP|5984\n64|Day-32 Part-2|PGBP|4069\n65|Day-33 Part-1|PGBP|4750\n66|Day-33 Part-2|PGBP|5396\n67|Day-34 Part-1|PGBP|5484\n68|Day-34 Part-2|PGBP|6182\n69|Day-35 Part-1|PGBP|6015\n70|Day-35 Part-2|PGBP|4507\n71|Day-36 Part-1|PGBP|6176\n72|Day-36 Part-2|PGBP|6109\n73|Day-37 Part-1|PGBP|5001\n74|Day-37 Part-2|Capital Gain Pending Question|5222\n75|Day-38 Part-1|Taxation on Political Parties|4343\n76|Day-38 Part-2|Taxation of Firm and LLP|5718\n77|Day-39 Part-1|Taxation of Firm and LLP|5050\n78|Day-39 Part-2|LLP and ICDS|4432\n79|Day-40 Part-1|AOP BOI|6000\n80|Day-40 Part-2|AOP BOI|4202\n81|Day-40 Part-3|ICDS|2625\n82|Day-41 Part-1|Clubbing of Income|8033\n83|Day-41 Part-2|Setoff Carry Forward|3259\n84|Day-42 Part-1|Setoff Carry Forward|5130\n85|Day-42 Part-2|Setoff Carry Forward|4962\n86|Day-43 Part-1|Deduction|5424\n87|Day-43 Part-2|Deduction|4776\n88|Day-44 Part-1|Deduction|5331\n89|Day-44 Part-2|Deduction|4624\n90|Day-45 Part-1|SEZ and AMT|6465\n91|Day-45 Part-2|SEZ and AMT|4020\n92|Day-46 Part-1|Deduction AMT|4706\n93|Day-46 Part-2|MAT|4953\n94|Day-47 Part-1|MAT|5509\n95|Day-47 Part-2|MAT|4682\n96|Day-48 Part-1|MAT|4070\n97|Day-48 Part-2|New Tax Regime|6565\n98|Day-49 Part-1|New Tax Regime|5742\n99|Day-49 Part-2|Co-operative Society|4114\n100|Day-50 Part-1|Business Trust|5828\n101|Day-50 Part-2|Investment Funds|3536\n102|Day-50 Part-3|Business Trust|1104\n103|Day-51 Part-1|Securitisation Trust and Taxation of NPO|4524\n104|Day-51 Part-2|Taxation of NPO|5004\n105|Day-52 Part-1|Taxation of NPO|5750\n106|Day-52 Part-2|Taxation of NPO|4930\n107|Day-53 Part-1|Taxation of NPO|6056\n108|Day-53 Part-2|Taxation of NPO|4867\n109|Day-54 Part-1|Taxation of NPO|5834\n110|Day-54 Part-2|Taxation of NPO|4927\n111|Day-55 Part-1|Taxation of NPO|5460\n112|Day-55 Part-2|DTAA|5475\n113|Day-56 Part-1|DTAA|5005\n114|Day-56 Part-2|DTAA|5887\n115|Day-57 Part-1|Transfer Pricing|6923\n116|Day-57 Part-2|Transfer Pricing|3420\n117|Day-58 Part-1|Transfer Pricing|4934\n118|Day-58 Part-2|Transfer Pricing|4466\n119|Day-59 Part-1|Transfer Pricing|5511\n120|Day-59 Part-2|Transfer Pricing|5243\n121|Day-60 Part-1|Transfer Pricing|5930\n122|Day-60 Part-2|Transfer Pricing|4930\n123|Day-61 Part-1|Transfer Pricing|6060\n124|Day-61 Part-2|Transfer Pricing|4039\n125|Day-62 Part-1|Return Filing and Assessment Procedure|5639\n126|Day-62 Part-2|Return Filing and Assessment Procedure|4671\n127|Day-63 Part-1|Return Filing and Assessment Procedure|5502\n128|Day-63 Part-2|Return Filing and Assessment Procedure|5086\n129|Day-64 Part-1|Income Tax Authorities|5744\n130|Day-64 Part-2|Income Tax Authorities|4617\n131|Day-65 Part-1|Income Tax Authorities|6376\n132|Day-65 Part-2|Income Tax Authorities|3932\n133|Day-66 Part-1|Income Tax Authorities|4957\n134|Day-66 Part-2|Assessment Procedure|5771\n135|Day-67 Part-1|Assessment Procedure|5791\n136|Day-67 Part-2|Assessment Procedure|5303\n137|Day-68 Part-1|Assessment Procedure|5454\n138|Day-68 Part-2|VDA|4836\n139|Day-69 Part-1|Assessment Procedure|5463\n140|Day-69 Part-2|Assessment Procedure|4920\n141|Day-70 Part-1|Adv Tax|6330\n142|Day-70 Part-2|Return Filing|4813\n143|Day-71 Part-1|Return Filing and Advance Ruling|5652\n144|Day-71 Part-2|DRC|4938\n145|Day-72 Part-1|Return Filing|5392\n146|Day-72 Part-2|Tonnage Taxation|5227\n147|Day-73 Part-1|GAAR|5231\n148|Day-73 Part-2|GAAR|7388\n149|Day-74 Part-1|Appeals and Revision|5634\n150|Day-74 Part-2|Appeals and Revision|5212\n153|Day-75 Part-1|Appeals and Revision|5428\n154|Day-75 Part-2|Misc|5536\n155|Day-76 Part-1|Misc|6325\n156|Day-76 Part-2|Penalties and Prosecution|6673\n157|Day-76 Part-3|Penalties and Prosecution and Remaining Part Assessment Procedure|7281\n158|Day-77 Part-1|Non Resident Taxation|5705\n159|Day-77 Part-2|Non Resident Taxation|4718\n160|Day-78 Part-1|Non Resident Taxation|5904\n161|Day-78 Part-2|Non Resident Taxation|4721\n162|Day-79 Part-1|Non Resident Taxation|5707\n163|Day-79 Part-2|Non Resident Taxation|4740\n164|Day-80 Part-1|Non Resident Taxation|5248\n165|Day-80 Part-2|Non Resident Taxation|5706\n166|Day-81 Part-1|TDS TCS|6549\n167|Day-81 Part-2|TDS TCS|4389\n168|Day-82 Part-1|TDS TCS|5779\n169|Day-82 Part-2|TDS TCS|8493\n170|Day-83 Part-1|TDS TCS|6587\n171|Day-83 Part-2|TDS TCS|5627\n172|Day-84 Part-1|TDS TCS|6043\n173|Day-84 Part-2|TDS TCS|4915\n174|Day-85 Part-1|TDS TCS|4399\n175|Day-85 Part-2|TDS TCS|5965\n176|Day-85 Part-3|Non Resident Taxation|6341\n177|Day-86 Part-1|Black Money|6831\n178|Day-86 Part-2|Black Money and Tax Audit|3067\n179|Day-87 Part-1|Tax Audit|6462\n180|Day-87 Part-2|Tax Audit|2633\n181|Day-87 Part-3|Remaining Concepts|4857\n182|Day-88 Part-1|BEPS|7277\n183|Day-88 Part-2|BEPS and Motivation|5280\n184|Day-89 Part-1|Model Tax Conventions|6797\n185|Day-89 Part-2|Tax Treaties|5025\n186|Day-90 Part-1|Tax Treaties|1791\n187|Day-90 Part-2|Latest Development In International Taxation|2971";

  function parseRaw(){
    return RAW.split("\n").filter(Boolean).map(function(line){
      var p = line.split("|");
      var no = p[0], day = p[1], topic = p[2], dur = Number(p[3]||0);
      return {
        subject: "DT",
        day: day,
        lectureNo: no,
        title: day + " \u00b7 " + topic,
        duration: dur,
        category: topic,
        raw: topic
      };
    });
  }

  function mergeDt(source){
    if(typeof state === "undefined" || !Array.isArray(source) || !source.length) return 0;
    var old = (state.items || []).filter(function(i){ return i.subject === "DT" && i.kind === "lecture"; });
    var other = (state.items || []).filter(function(i){ return !(i.subject === "DT" && i.kind === "lecture"); });
    var merged = source.map(function(r, idx){
      var match = old.find(function(i){ return String(i.no||"") === String(r.lectureNo||""); })
        || old.find(function(i){ return (i.title||"") === (r.title||""); });
      return {
        id: (match && match.id) || ("pre-DT-" + (r.lectureNo || idx)),
        subject: "DT",
        kind: "lecture",
        no: String(r.lectureNo || (idx + 1)),
        title: r.title || ("Lecture " + (r.lectureNo || idx + 1)),
        day: r.day || "",
        chapter: r.category || r.day || "",
        duration: Number(r.duration || 0),
        category: r.category || "",
        concepts: r.raw || "",
        progress: Number(match && match.progress || 0),
        questionPct: Number(match && match.questionPct || 0),
        notesPct: Number(match && match.notesPct || 0),
        completedAt: (match && match.completedAt) || "",
        plannedDate: (match && match.plannedDate) || "",
        dueDate: (match && match.dueDate) || "",
        rev: { r1: 0, r2: 0, r3: 0, ...(match && match.rev || {}) }
      };
    });
    state.items = other.concat(merged);
    var dtSub = (state.subjects || []).find(function(s){ return s.id === "DT"; });
    if(dtSub){
      dtSub.mode = "lecture";
      dtSub.desc = "Final DT regular batch \u00b7 " + merged.length + " lectures \u00b7 ~265h";
    }
    try{ if(typeof save === "function") save(); }catch(e){}
    return merged.length;
  }

  function load(){
    if(loading) return;
    loading = true;
    try{
      var data = parseRaw();
      var n = mergeDt(data);
      try{ localStorage.setItem(FLAG, String(n)); }catch(e){}
      if(typeof render === "function") render();
      if(typeof toast === "function" && n){
        var prev = null;
        try{ prev = localStorage.getItem(FLAG + "-toast"); }catch(e){}
        if(prev !== String(n)){
          toast("DT lectures loaded \u00b7 " + n + " videos");
          try{ localStorage.setItem(FLAG + "-toast", String(n)); }catch(e){}
        }
      }
    }catch(e){
      console.warn("DT lecture load failed", e);
    } finally {
      loading = false;
    }
  }

  setTimeout(load, 600);
  setTimeout(load, 2000);
})();
