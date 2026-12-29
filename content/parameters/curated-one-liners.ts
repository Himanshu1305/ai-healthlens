/**
 * content/parameters/curated-one-liners.ts — Tier 1.5: one checked sentence for
 * every dictionary test that has no guide page, so those cards never depend on
 * a live model call. Keys are the EXACT dictionary display names. The comment
 * above each entry is the page the sentence was checked against (2026-12-27).
 * PubMed entries (including StatPearls chapters) were read through NCBI's API.
 * Not yet reviewed by a doctor. When a test gets a guide page, Tier 1 wins.
 */

export const CURATED_ONE_LINERS: Record<string, string> = {
  // https://www.testing.com/tests/vitamin-d-25-dihydroxy-calcitriol-test/
  "1,25-Dihydroxy Vitamin D":
    "1,25-Dihydroxy Vitamin D measures the active form of vitamin D made by the kidneys, and labs use it to check how the body handles vitamin D and calcium.",
  // https://pubmed.ncbi.nlm.nih.gov/31536251/
  "11-Deoxycorticosterone":
    "11-Deoxycorticosterone measures an adrenal hormone made on the way to aldosterone, and labs use it to check how the adrenal glands produce hormones.",
  // https://pubmed.ncbi.nlm.nih.gov/28846271/
  "11-Deoxycortisol":
    "11-Deoxycortisol measures a hormone made one step before cortisol, and labs use it to check how the adrenal glands produce cortisol.",
  // https://pubmed.ncbi.nlm.nih.gov/30725945/
  "17-OH Pregnenolone":
    "17-OH Pregnenolone measures an early building block of adrenal hormones, and labs use it to check how the adrenal glands make steroid hormones.",
  // https://pubmed.ncbi.nlm.nih.gov/29630216/
  "21-Deoxycortisol":
    "21-Deoxycortisol measures a steroid made in the adrenal glands, and labs use it to check how well a key adrenal enzyme step is working.",
  // https://medlineplus.gov/ency/article/003703.htm
  "24-Hour Urine Free Cortisol":
    "24-Hour Urine Free Cortisol measures cortisol passed into urine over a day, and labs use it to check how much cortisol the adrenal glands produce.",
  // https://medlineplus.gov/ency/article/003622.htm
  "24-Hour Urine Protein":
    "24-Hour Urine Protein measures the protein passed into urine over a day, and labs use it to check how well the kidneys are filtering.",
  // https://medlineplus.gov/ency/article/003575.htm
  "5'-Nucleotidase":
    "5'-Nucleotidase measures an enzyme made by the liver, and labs use it to check the liver and bile ducts.",
  // https://www.testing.com/tests/angiotensin-converting-enzyme-ace/
  "ACE (Angiotensin Converting Enzyme)":
    "ACE (Angiotensin Converting Enzyme) measures an enzyme that helps regulate blood pressure, and labs use it mainly to help assess and follow sarcoidosis.",
  // https://www.testing.com/tests/antidiuretic-hormone-adh/
  "ADH (Vasopressin)":
    "ADH (Vasopressin) measures the hormone that helps the kidneys hold on to water, and labs use it to check water and sodium balance.",
  // https://www.testing.com/tests/antistreptolysin-o-aso/
  "ASO Titre":
    "ASO Titre measures antibodies against a toxin made by streptococcus bacteria, and labs use it to check for a recent strep exposure.",
  // https://pubmed.ncbi.nlm.nih.gov/21593496/
  "Active B12 (Holotranscobalamin)":
    "Active B12 (Holotranscobalamin) measures the portion of vitamin B12 that cells can take up, and labs use it to check vitamin B12 status.",
  // https://www.testing.com/tests/adenosine-deaminase/
  "Adenosine Deaminase (ADA)":
    "Adenosine Deaminase (ADA) measures an enzyme linked to immune cell activity, and labs often check it in body fluids to see how the immune system is responding.",
  // https://www.testing.com/tests/adiponectin-test/
  "Adiponectin":
    "Adiponectin measures a hormone made by fat tissue, and labs use it to check aspects of metabolic health.",
  // https://medlineplus.gov/ency/article/003540.htm
  "Albumin Fraction (Electrophoresis)":
    "Albumin Fraction (Electrophoresis) measures albumin, the most plentiful blood protein, separated from other proteins, and labs use it to check protein balance.",
  // https://www.testing.com/tests/aldolase/
  "Aldolase":
    "Aldolase measures an enzyme found mainly in muscle and liver, and labs use it to check for muscle damage.",
  // https://www.testing.com/tests/aldosterone-and-renin/
  "Aldosterone/Renin Ratio":
    "Aldosterone/Renin Ratio compares two hormones that control salt and fluid balance, and labs use it to check how blood pressure is being regulated.",
  // https://www.testing.com/tests/alpha-1-antitrypsin/
  "Alpha-1 Antitrypsin":
    "Alpha-1 Antitrypsin measures a protein made by the liver that protects the lungs, and labs use it to check lung and liver health.",
  // https://medlineplus.gov/ency/article/003540.htm
  "Alpha-1 Globulin":
    "Alpha-1 Globulin measures one group of blood proteins separated by electrophoresis, and labs use it to check the body's protein pattern.",
  // https://medlineplus.gov/ency/article/003540.htm
  "Alpha-2 Globulin":
    "Alpha-2 Globulin measures one group of blood proteins separated by electrophoresis, and labs use it to check the body's protein pattern.",
  // https://pubmed.ncbi.nlm.nih.gov/39536138/
  "Aluminium":
    "Aluminium measures the amount of aluminium in body samples, and labs use it to check for build-up, especially when kidney function is reduced.",
  // https://medlineplus.gov/lab-tests/crystals-in-urine/
  // https://pubmed.ncbi.nlm.nih.gov/8671802/
  "Amorphous Deposits":
    "Amorphous Deposits are tiny shapeless crystals seen when urine is viewed under a microscope, and labs note them while checking the make-up of urine.",
  // https://www.testing.com/tests/amylase/
  "Amylase":
    "Amylase measures an enzyme that helps digest starches, and labs use it mainly to check the pancreas.",
  // https://www.testing.com/tests/androstenedione/
  "Androstenedione":
    "Androstenedione measures a hormone made by the adrenal glands, ovaries and testes, and labs use it to check how these glands produce sex hormones.",
  // https://www.testing.com/tests/cyclic-citrullinated-peptide-antibody/
  "Anti-CCP":
    "Anti-CCP measures antibodies against citrullinated proteins, and labs use it to help assess joint complaints such as possible rheumatoid arthritis.",
  // https://www.testing.com/tests/anticentromere-antibody/
  "Anti-Centromere Antibody":
    "Anti-Centromere Antibody measures antibodies against part of the chromosomes, and labs use it to help assess certain autoimmune conditions.",
  // https://www.testing.com/tests/islet-autoantibodies-diabetes/
  "Anti-GAD Antibody":
    "Anti-GAD Antibody measures antibodies linked to the insulin-making cells of the pancreas, and labs use it to help tell types of diabetes apart.",
  // https://www.testing.com/tests/hepatitis-b-immunity-status-test/
  "Anti-HBs":
    "Anti-HBs measures antibodies to the surface of the hepatitis B virus, and labs use it to check immunity after vaccination or past exposure.",
  // https://www.testing.com/tests/hepatitis-c-test/
  "Anti-HCV":
    "Anti-HCV measures antibodies to the hepatitis C virus, and labs use it to check whether the body has been exposed to the virus.",
  // https://www.testing.com/tests/jo-1-antibody/
  "Anti-Jo-1":
    "Anti-Jo-1 measures an antibody against a protein involved in building other proteins, and labs use it to help assess muscle and lung autoimmune conditions.",
  // https://www.testing.com/tests/extractable-nuclear-antigen-antibodies-ena-panel/
  "Anti-SSA (Ro)":
    "Anti-SSA (Ro) measures antibodies against a protein from inside cells, and labs use it to help assess autoimmune conditions.",
  // https://www.testing.com/tests/extractable-nuclear-antigen-antibodies-ena-panel/
  "Anti-SSB (La)":
    "Anti-SSB (La) measures antibodies against a protein from inside cells, and labs use it to help assess autoimmune conditions.",
  // https://www.testing.com/tests/scleroderma-antibody/
  "Anti-Scl-70":
    "Anti-Scl-70 measures an autoantibody against a protein in the cell nucleus, and labs use it to help assess scleroderma.",
  // https://www.testing.com/tests/sm-rnp-antibody/
  "Anti-Sm":
    "Anti-Sm measures an autoantibody against Smith proteins inside cells, and labs use it to help assess lupus.",
  // https://www.testing.com/tests/heparin-anti-xa/
  "Anti-Xa Level":
    "Anti-Xa Level measures how strongly blood-thinning medicine is acting on a clotting factor, and labs use it to check treatment levels.",
  // https://www.testing.com/tests/anti-dsdna/
  "Anti-dsDNA":
    "Anti-dsDNA measures antibodies that target the body's own DNA, and labs use it to help assess and follow lupus.",
  // https://www.testing.com/tests/celiac-disease-antibody-tests/
  "Anti-tTG IgA":
    "Anti-tTG IgA measures IgA antibodies against a gut enzyme called tissue transglutaminase, and labs use it to check for a reaction to gluten.",
  // https://www.testing.com/tests/celiac-disease-antibody-tests/
  "Anti-tTG IgG":
    "Anti-tTG IgG measures IgG antibodies against tissue transglutaminase, and labs use it to check for gluten reactions, especially when IgA levels are low.",
  // https://www.testing.com/tests/cardiolipin-antibodies/
  "Anticardiolipin IgG":
    "Anticardiolipin IgG measures IgG antibodies against cardiolipin, a substance in cell membranes, and labs use it to help assess unexplained clotting.",
  // https://www.testing.com/tests/cardiolipin-antibodies/
  "Anticardiolipin IgM":
    "Anticardiolipin IgM measures IgM antibodies against cardiolipin, a substance in cell membranes, and labs use it to help assess unexplained clotting.",
  // https://pubmed.ncbi.nlm.nih.gov/39383292/
  "Antimony":
    "Antimony measures the metal antimony in body samples, and labs use it to check for harmful exposure.",
  // https://www.testing.com/tests/antithrombin/
  "Antithrombin III":
    "Antithrombin III measures a protein that helps keep blood clotting under control, and labs use it to investigate unusual or repeated clotting.",
  // https://www.testing.com/tests/arsenic-blood-test/
  "Arsenic":
    "Arsenic measures arsenic in the blood or other samples, and labs use it to check for recent or harmful exposure.",
  // https://pubmed.ncbi.nlm.nih.gov/40287685/
  "Atherogenic Index of Plasma":
    "Atherogenic Index of Plasma is calculated from triglycerides and HDL cholesterol, and it is used to look at blood fats in relation to heart health.",
  // https://www.testing.com/tests/blood-urea-nitrogen-bun/
  "BUN (Blood Urea Nitrogen)":
    "BUN (Blood Urea Nitrogen) measures urea nitrogen, a waste product the kidneys remove, and labs use it to check how well the kidneys are working.",
  // https://medlineplus.gov/ency/article/003657.htm
  "Band Forms":
    "Band Forms count young white blood cells called bands, and labs use it to check how actively the body is making infection-fighting cells.",
  // https://medlineplus.gov/lab-tests/heavy-metal-testing/
  "Barium":
    "Barium measures the metal barium in body samples, and labs use it to check for possibly harmful exposure.",
  // https://pubmed.ncbi.nlm.nih.gov/40870384/
  "Base Excess":
    "Base Excess is calculated from a blood gas sample, and labs use it to check the body's acid and base balance.",
  // https://pubmed.ncbi.nlm.nih.gov/36251820/
  "Beryllium":
    "Beryllium measures or tests the body's response to the metal beryllium, and labs use it to check for harmful workplace exposure.",
  // https://medlineplus.gov/ency/article/003540.htm
  "Beta Globulin":
    "Beta Globulin measures a group of blood proteins separated by electrophoresis, and labs use it to check the body's protein pattern.",
  // https://medlineplus.gov/ency/article/003540.htm
  "Beta-1 Globulin":
    "Beta-1 Globulin measures part of the beta group of blood proteins, and labs use it to check the body's protein pattern.",
  // https://medlineplus.gov/ency/article/003540.htm
  "Beta-2 Globulin":
    "Beta-2 Globulin measures part of the beta group of blood proteins, and labs use it to check the body's protein pattern.",
  // https://www.testing.com/tests/beta-2-glycoprotein-1-antibodies/
  "Beta-2 Glycoprotein I IgG":
    "Beta-2 Glycoprotein I IgG measures IgG autoantibodies linked with unwanted blood clotting, and labs use it to help assess unexplained clots.",
  // https://www.testing.com/tests/beta-2-glycoprotein-1-antibodies/
  "Beta-2 Glycoprotein I IgM":
    "Beta-2 Glycoprotein I IgM measures IgM autoantibodies linked with unwanted blood clotting, and labs use it to help assess unexplained clots.",
  // https://www.testing.com/tests/c-telopeptide-ctx-test/
  "Beta-CrossLaps (CTX)":
    "Beta-CrossLaps (CTX) measures a collagen fragment released when bone is broken down, and labs use it to check bone turnover.",
  // https://www.testing.com/tests/blood-ketones/
  "Beta-Hydroxybutyrate":
    "Beta-Hydroxybutyrate measures a ketone made when the body burns fat for fuel, and labs use it to check ketone levels.",
  // https://www.testing.com/tests/testosterone/
  "Bioavailable Testosterone":
    "Bioavailable Testosterone measures the testosterone that is free or loosely bound and able to act, and labs use it to check hormone balance.",
  // https://pubmed.ncbi.nlm.nih.gov/392661/
  "Bismuth":
    "Bismuth measures the metal bismuth in blood or urine, and labs use it to check for excessive exposure.",
  // https://medlineplus.gov/ency/article/003656.htm
  "Bleeding Time":
    "Bleeding Time measures how quickly small skin vessels stop bleeding, and labs use it to check how platelets help form a plug.",
  // https://medlineplus.gov/lab-tests/blood-glucose-test/
  "Blood Glucose":
    "Blood Glucose measures the sugar in the blood, and labs use it to check how the body handles sugar.",
  // https://www.testing.com/tests/blood-typing/
  "Blood Group (ABO)":
    "Blood Group (ABO) identifies which ABO type a person's red blood cells belong to, and labs use it to match blood safely.",
  // https://www.testing.com/tests/blood-gases/
  "Blood pH":
    "Blood pH measures how acidic or alkaline the blood is, and labs use it with other blood gases to check acid and base balance.",
  // https://www.testing.com/tests/cd4-count/
  "CD4 Count":
    "CD4 Count measures the number of CD4 white blood cells, and labs use it to check the strength of the immune system.",
  // https://www.testing.com/tests/lymphocyte-subset-panel/
  "CD4/CD8 Ratio":
    "CD4/CD8 Ratio compares two types of T white blood cells, and labs use it to check the balance of the immune system.",
  // https://www.testing.com/tests/lymphocyte-subset-panel/
  "CD8 Count":
    "CD8 Count measures CD8 T white blood cells, which attack infected cells, and labs use it to check the immune system.",
  // https://www.testing.com/tests/cytomegalovirus-cmv-tests/
  "CMV IgG":
    "CMV IgG measures longer-lasting antibodies to cytomegalovirus, and labs use it to check for past exposure to the virus.",
  // https://www.testing.com/tests/cytomegalovirus-cmv-tests/
  "CMV IgM":
    "CMV IgM measures early antibodies to cytomegalovirus, and labs use it with other results to check for recent exposure to the virus.",
  // https://pubmed.ncbi.nlm.nih.gov/30725651/
  "Cadmium":
    "Cadmium measures the metal cadmium in blood or urine, and labs use it to check for harmful exposure.",
  // https://pubmed.ncbi.nlm.nih.gov/34501532/
  "Caesium":
    "Caesium measures the element caesium in body samples, and labs use it to check for unusual environmental exposure.",
  // https://www.testing.com/tests/carbamazepine/
  "Carbamazepine":
    "Carbamazepine measures the level of carbamazepine in the blood, and labs use it to check that the amount stays in the intended range.",
  // https://www.testing.com/tests/alcohol-blood-test/
  "Carbohydrate-Deficient Transferrin (CDT)":
    "Carbohydrate-Deficient Transferrin (CDT) measures a changed form of the iron-carrying protein transferrin, and labs use it to help assess heavy alcohol use.",
  // https://www.testing.com/tests/ceruloplasmin/
  "Ceruloplasmin":
    "Ceruloplasmin measures the main protein that carries copper in the blood, and labs use it to check how the body handles copper.",
  // https://pubmed.ncbi.nlm.nih.gov/35120141/
  "Chikungunya IgM":
    "Chikungunya IgM measures early antibodies to the mosquito-borne chikungunya virus, and labs use it to check for recent exposure.",
  // https://www.testing.com/tests/cholinesterase-test/
  "Cholinesterase":
    "Cholinesterase measures enzymes that help the nervous system work, and labs use it to check for certain pesticide exposure or anaesthetic sensitivity.",
  // https://pubmed.ncbi.nlm.nih.gov/38261677/
  "Chromium":
    "Chromium measures the metal chromium in body samples, and labs use it to check for excessive exposure.",
  // https://pubmed.ncbi.nlm.nih.gov/38319015/
  "Clotting Time":
    "Clotting Time measures how long blood takes to clot, and labs use it as a simple check of the clotting system.",
  // https://pubmed.ncbi.nlm.nih.gov/41373088/
  "Clozapine":
    "Clozapine measures the level of clozapine in the blood, and labs use it to check that the amount stays in the intended range.",
  // https://www.testing.com/tests/cobalt-blood-test/
  "Cobalt":
    "Cobalt measures cobalt in the blood, and labs use it to check for overexposure, for example from some metal implants or workplaces.",
  // https://www.testing.com/tests/coenzyme-q10-test/
  "Coenzyme Q10":
    "Coenzyme Q10 measures coenzyme Q10, a substance cells use to make energy, and labs use it to check its level in the blood.",
  // https://www.testing.com/tests/complement/
  "Complement C3":
    "Complement C3 measures C3, a protein in the immune system's complement group, and labs use it to check immune activity.",
  // https://www.testing.com/tests/complement/
  "Complement C4":
    "Complement C4 measures C4, a protein in the immune system's complement group, and labs use it to check immune activity.",
  // https://www.testing.com/tests/calcium/
  "Corrected Calcium":
    "Corrected Calcium is a calcium result adjusted for the blood protein albumin, and labs use it to check calcium levels when albumin is unusual.",
  // https://pubmed.ncbi.nlm.nih.gov/30725945/
  "Corticosterone":
    "Corticosterone measures a steroid hormone made by the adrenal glands, and labs use it to check how the adrenal glands produce hormones.",
  // https://www.testing.com/tests/cortisol-am-and-pm-test/
  "Cortisol (Evening)":
    "Cortisol (Evening) measures the stress hormone cortisol later in the day, and labs use it to check the daily rhythm of the adrenal glands.",
  // https://www.testing.com/tests/cortisol-am-and-pm-test/
  "Cortisol (Morning)":
    "Cortisol (Morning) measures the stress hormone cortisol early in the day, when it is usually highest, and labs use it to check adrenal function.",
  // https://www.testing.com/tests/cortisone-serum-lcms/
  "Cortisone":
    "Cortisone measures cortisone, the inactive form of cortisol, and labs use it to check how adrenal hormones are being handled.",
  // https://www.testing.com/tests/creatinine-clearance/
  "Creatinine Clearance":
    "Creatinine Clearance uses blood and urine creatinine to estimate how quickly the kidneys clear waste, and labs use it to check kidney function.",
  // https://www.testing.com/tests/cyclosporine/
  "Cyclosporine":
    "Cyclosporine measures the level of cyclosporine in the blood, and labs use it to check that the amount stays in the intended range.",
  // https://www.testing.com/tests/dehydroepiandrosterone-test/
  "DHEA":
    "DHEA measures a hormone made mainly by the adrenal glands that the body turns into sex hormones, and labs use it to check adrenal function.",
  // https://www.testing.com/tests/celiac-disease-antibody-tests/
  "Deamidated Gliadin IgG":
    "Deamidated Gliadin IgG measures IgG antibodies to a changed form of gluten protein, and labs use it to check for a reaction to gluten.",
  // https://www.testing.com/tests/dengue-fever-test/
  "Dengue IgG":
    "Dengue IgG measures longer-lasting antibodies to dengue virus, and labs use it to check for past or repeat exposure.",
  // https://www.testing.com/tests/dengue-fever-test/
  "Dengue IgM":
    "Dengue IgM measures early antibodies to dengue virus, and labs use it to check for recent exposure.",
  // https://www.testing.com/tests/dengue-fever-test/
  "Dengue NS1 Antigen":
    "Dengue NS1 Antigen detects a dengue virus protein in the blood, and labs use it early in a fever to check for the virus.",
  // https://www.testing.com/tests/digoxin/
  "Digoxin":
    "Digoxin measures the level of digoxin in the blood, and labs use it to check that the amount is neither too low nor too high.",
  // https://www.testing.com/tests/dihydrotestosterone-test/
  "Dihydrotestosterone (DHT)":
    "Dihydrotestosterone (DHT) measures DHT, a strong male-type hormone made from testosterone, and labs use it to check hormone activity.",
  // https://www.testing.com/tests/epstein-barr-virus-ebv-antibody-tests/
  "EBV VCA IgG":
    "EBV VCA IgG measures longer-lasting antibodies to a coat protein of Epstein-Barr virus, and labs use it to check for past exposure.",
  // https://www.testing.com/tests/epstein-barr-virus-ebv-antibody-tests/
  "EBV VCA IgM":
    "EBV VCA IgM measures early antibodies to a coat protein of Epstein-Barr virus, and labs use it to check for recent exposure.",
  // https://pubmed.ncbi.nlm.nih.gov/38048934/
  "ELF Score":
    "ELF Score combines blood markers linked with liver scarring, and labs use it to check how much scarring the liver may have.",
  // https://www.testing.com/tests/extractable-nuclear-antigen-antibodies-ena-panel/
  "ENA Screen":
    "ENA Screen looks for antibodies against a set of proteins from inside cells, and labs use it to help assess autoimmune conditions.",
  // https://www.testing.com/tests/celiac-disease-antibody-tests/
  "Endomysial Antibody IgA":
    "Endomysial Antibody IgA measures IgA antibodies against tissue around gut muscle fibres, and labs use it to check for a reaction to gluten.",
  // https://www.testing.com/tests/erythropoietin/
  "Erythropoietin":
    "Erythropoietin measures a kidney hormone that tells bone marrow to make red blood cells, and labs use it to check red cell production.",
  // https://www.testing.com/tests/estradiol-test-ultrasensitive-test/
  "Estradiol, Sensitive":
    "Estradiol, Sensitive measures very low levels of the estrogen estradiol, and labs use it to check hormone balance in men, children and after menopause.",
  // https://medlineplus.gov/ency/article/007311.htm
  "Estriol (uE3)":
    "Estriol (uE3) measures a form of estrogen made by the baby and placenta, and labs use it in pregnancy checks of the baby's development.",
  // https://www.testing.com/tests/estrone-test/
  "Estrone (E1)":
    "Estrone (E1) measures estrone, one of the body's three main estrogens, and labs use it to check hormone balance.",
  // https://www.testing.com/tests/alcohol-blood-test/
  "Ethanol (Blood Alcohol)":
    "Ethanol (Blood Alcohol) measures the amount of alcohol in the blood, and labs use it to check recent drinking or possible alcohol poisoning.",
  // https://pubmed.ncbi.nlm.nih.gov/26982492/
  "Everolimus":
    "Everolimus measures the level of everolimus in the blood, and labs use it to check that the amount stays in the intended range.",
  // https://pubmed.ncbi.nlm.nih.gov/16729309/
  "FIB-4 Index":
    "FIB-4 Index is calculated from age, liver enzymes and platelet count, and doctors use it to estimate the chance of significant liver scarring.",
  // https://medlineplus.gov/ency/article/003679.htm
  "Factor IX":
    "Factor IX measures the activity of clotting factor nine, and labs use it to check how well the blood can clot.",
  // https://medlineplus.gov/ency/article/003678.htm
  "Factor VIII":
    "Factor VIII measures the activity of clotting factor eight, and labs use it to check how well the blood can clot.",
  // https://www.testing.com/tests/calprotectin/
  "Faecal Calprotectin":
    "Faecal Calprotectin measures a white blood cell protein in stool, and labs use it to check for inflammation in the bowel.",
  // https://www.testing.com/tests/stool-elastase/
  "Faecal Elastase":
    "Faecal Elastase measures a pancreas enzyme in stool, and labs use it to check how well the pancreas supplies digestive enzymes.",
  // https://www.testing.com/tests/fecal-immunochemical-test/
  "Faecal Immunochemical Test (FIT)":
    "Faecal Immunochemical Test (FIT) looks for hidden blood in stool, and labs use it mainly as an early bowel health check.",
  // https://www.testing.com/tests/fecal-fat/
  "Fat Globules":
    "Fat Globules looks for fat droplets in stool, and labs use it to check how well the body digests and absorbs fats.",
  // https://www.testing.com/tests/fibrinogen/
  "Fibrinogen":
    "Fibrinogen measures a protein the liver makes to form clots, and labs use it to check how well the blood can clot.",
  // https://pubmed.ncbi.nlm.nih.gov/36991023/
  "Free Androgen Index":
    "Free Androgen Index compares total testosterone with the protein that binds it, and labs use it to estimate how much hormone is available to act.",
  // https://www.testing.com/tests/g6pd/
  "G6PD (Quantitative)":
    "G6PD (Quantitative) measures the activity of an enzyme that protects red blood cells, and labs use it to check how much of the enzyme is present.",
  // https://pubmed.ncbi.nlm.nih.gov/31424800/
  "Galectin-3":
    "Galectin-3 measures a protein linked to scarring and inflammation, and doctors use it alongside other results in assessing the heart.",
  // https://medlineplus.gov/ency/article/003540.htm
  "Gamma Globulin":
    "Gamma Globulin measures the group of blood proteins that includes antibodies, and labs use it to check the immune system and protein pattern.",
  // https://www.testing.com/tests/gastrin/
  "Gastrin":
    "Gastrin measures a stomach hormone that triggers acid release, and labs use it to help investigate stubborn stomach ulcers.",
  // https://medlineplus.gov/ency/article/003466.htm
  "Glucose (1 Hour)":
    "Glucose (1 Hour) measures blood sugar one hour after a glucose drink, and labs use it to check how the body handles sugar.",
  // https://www.testing.com/tests/glucose-tolerance-test/
  "Glucose (2 Hours)":
    "Glucose (2 Hours) measures blood sugar two hours after a glucose drink, and labs use it to check how the body handles sugar.",
  // https://www.testing.com/tests/helicobacter-pylori-h-pylori-testing/
  "H. pylori IgG":
    "H. pylori IgG measures antibodies to the stomach bacterium Helicobacter pylori, and labs use it to check for exposure, though it cannot tell past from present.",
  // https://www.testing.com/tests/helicobacter-pylori-h-pylori-testing/
  "H. pylori Stool Antigen":
    "H. pylori Stool Antigen looks for proteins of the stomach bacterium Helicobacter pylori in stool, and labs use it to check for current presence.",
  // https://www.testing.com/tests/hepatitis-b-test/
  "HBV DNA (Viral Load)":
    "HBV DNA (Viral Load) measures the amount of hepatitis B virus genetic material in the blood, and labs use it to follow how active the virus is.",
  // https://www.testing.com/tests/hepatitis-b-test/
  "HBeAg":
    "HBeAg detects the hepatitis B e antigen, a viral protein, and labs use it to check how actively the virus is multiplying.",
  // https://www.testing.com/tests/hepatitis-b-test/
  "HBsAg":
    "HBsAg detects a protein on the surface of hepatitis B virus, and labs use it to check whether the virus is present.",
  // https://pubmed.ncbi.nlm.nih.gov/23090000/
  "HBsAg Quantitative":
    "HBsAg Quantitative measures how much hepatitis B surface protein is in the blood, and doctors use it to follow hepatitis B over time.",
  // https://www.testing.com/tests/hepatitis-c-test/
  "HCV RNA (Viral Load)":
    "HCV RNA (Viral Load) measures hepatitis C virus genetic material in the blood, and labs use it to check whether the virus is currently present.",
  // https://pubmed.ncbi.nlm.nih.gov/33766067/
  "HDL/LDL Ratio":
    "HDL/LDL Ratio compares HDL and LDL cholesterol, and it is used to look at the balance of blood fats in relation to heart health.",
  // https://medlineplus.gov/lab-tests/hiv-screening-test/
  "HIV 1 & 2 Antibody":
    "HIV 1 & 2 Antibody looks for antibodies the body makes against HIV types one and two, and labs use it to check for HIV.",
  // https://www.testing.com/tests/hiv-viral-load/
  "HIV-1 RNA (Viral Load)":
    "HIV-1 RNA (Viral Load) measures HIV-1 genetic material in the blood, and labs use it to check for the virus and follow its amount.",
  // https://medlineplus.gov/lab-tests/herpes-hsv-test/
  "HSV-1 IgG":
    "HSV-1 IgG measures longer-lasting antibodies to herpes simplex virus type one, and labs use it to check for past exposure.",
  // https://medlineplus.gov/lab-tests/herpes-hsv-test/
  "HSV-1 IgM":
    "HSV-1 IgM measures early antibodies to herpes simplex virus type one, which can be hard to interpret on their own.",
  // https://medlineplus.gov/lab-tests/herpes-hsv-test/
  "HSV-2 IgG":
    "HSV-2 IgG measures longer-lasting antibodies to herpes simplex virus type two, and labs use it to check for past exposure.",
  // https://medlineplus.gov/lab-tests/herpes-hsv-test/
  "HSV-2 IgM":
    "HSV-2 IgM measures early antibodies to herpes simplex virus type two, which can be hard to interpret on their own.",
  // https://www.testing.com/tests/haptoglobin/
  "Haptoglobin":
    "Haptoglobin measures a liver protein that mops up haemoglobin from broken red cells, and labs use it to check how fast red cells break down.",
  // https://medlineplus.gov/ency/article/003639.htm
  "HbA0":
    "HbA0 is the main, unmodified form of adult haemoglobin, and labs report it when checking the types of haemoglobin present.",
  // https://www.testing.com/tests/hemoglobinopathy-evaluation/
  "HbA2":
    "HbA2 measures a minor form of adult haemoglobin, and labs use it to check for inherited haemoglobin variations such as thalassaemia trait.",
  // https://www.testing.com/tests/hemoglobinopathy-evaluation/
  "HbF (Foetal Haemoglobin)":
    "HbF (Foetal Haemoglobin) measures the haemoglobin made mainly before birth, and labs use it to check for inherited haemoglobin variations.",
  // https://www.testing.com/tests/sickle-cell-tests/
  "HbS (Sickle Haemoglobin)":
    "HbS (Sickle Haemoglobin) measures sickle haemoglobin, an inherited variant, and labs use it to check for sickle cell trait or related conditions.",
  // https://www.testing.com/tests/hepatitis-a-test/
  "Hepatitis A IgM":
    "Hepatitis A IgM measures early antibodies to hepatitis A virus, and labs use it to check for a current or recent exposure.",
  // https://www.testing.com/tests/hepatitis-b-core-antibody-test/
  "Hepatitis B Core Antibody, Total":
    "Hepatitis B Core Antibody, Total measures all antibodies to the core of hepatitis B virus, and labs use it to check for past or present exposure.",
  // https://pubmed.ncbi.nlm.nih.gov/23026902/
  "Hepatitis E IgM":
    "Hepatitis E IgM measures early antibodies to hepatitis E virus, and labs use it to check for recent exposure.",
  // https://www.testing.com/tests/troponin/
  "High-Sensitivity Troponin I":
    "High-Sensitivity Troponin I measures very small amounts of a heart muscle protein in blood, and labs use it to check for heart muscle injury.",
  // https://pubmed.ncbi.nlm.nih.gov/32809711/
  "Hypochromic Red Cells":
    "Hypochromic Red Cells measures the share of red cells that look pale from less haemoglobin, and labs use it to check iron supply to red cells.",
  // https://pubmed.ncbi.nlm.nih.gov/25213432/
  "IGFBP-3":
    "IGFBP-3 measures the main protein that carries a growth factor in blood, and labs use it to help check growth hormone activity.",
  // https://medlineplus.gov/ency/article/003657.htm
  "Immature Cells":
    "Immature Cells counts young blood cells not usually seen in circulation, and labs use it to check how the bone marrow is releasing cells.",
  // https://www.testing.com/tests/white-blood-cell-wbc-differential/
  "Immature Granulocyte %":
    "Immature Granulocyte % shows what share of white blood cells are young granulocytes, and labs use it to check how actively the marrow is releasing them.",
  // https://www.testing.com/tests/white-blood-cell-wbc-differential/
  "Immature Granulocytes (IG)":
    "Immature Granulocytes (IG) counts young white blood cells released early from bone marrow, and labs use it to check how the immune system is responding.",
  // https://medlineplus.gov/ency/article/007311.htm
  "Inhibin A":
    "Inhibin A measures a hormone made by the placenta in pregnancy, and labs include it in blood checks of the baby's development.",
  // https://www.testing.com/tests/inhibin-b-infertility/
  "Inhibin B":
    "Inhibin B measures a hormone made by the ovaries and testes, and labs use it to check reproductive function and fertility.",
  // https://medlineplus.gov/lab-tests/insulin-in-blood-test/
  "Insulin (Random)":
    "Insulin (Random) measures the hormone insulin in blood taken at any time, and labs use it to check how the body manages sugar.",
  // https://www.testing.com/tests/islet-autoantibodies-diabetes/
  "Insulin Antibody":
    "Insulin Antibody measures antibodies against insulin, and labs use it to help understand the cause of blood sugar problems.",
  // https://pubmed.ncbi.nlm.nih.gov/29939616/
  "Insulin Resistance Score":
    "Insulin Resistance Score is calculated from blood results such as sugar and insulin, and it is used to estimate how well the body responds to insulin.",
  // https://www.testing.com/tests/interleukin-6/
  "Interleukin-6 (IL-6)":
    "Interleukin-6 (IL-6) measures a protein that signals inflammation, and labs use it to check how strongly the immune system is reacting.",
  // https://www.testing.com/tests/serum-free-light-chains/
  "Kappa Free Light Chain":
    "Kappa Free Light Chain measures free kappa light chains, pieces of antibodies, and labs use it to check antibody-making plasma cells.",
  // https://www.testing.com/tests/serum-free-light-chains/
  "Kappa/Lambda Ratio":
    "Kappa/Lambda Ratio compares the two types of free antibody light chains, and labs use it to check antibody-making plasma cells.",
  // https://medlineplus.gov/lab-tests/ketones-in-urine/
  "Ketone Bodies":
    "Ketone Bodies measures ketones, substances made when the body burns fat for fuel, and labs use it to check whether they are building up.",
  // https://pubmed.ncbi.nlm.nih.gov/41152063/
  "Kidney Failure Risk (KFRE)":
    "Kidney Failure Risk (KFRE) is a calculated estimate that draws on kidney test results, and doctors use it to plan kidney care and referrals.",
  // https://www.testing.com/tests/ldl-particle-testing-ldl-p/
  "LDL Particle Number":
    "LDL Particle Number counts the number of LDL particles in blood, and labs use it to add detail about cholesterol and heart health.",
  // https://www.testing.com/tests/lactate/
  "Lactate":
    "Lactate measures lactic acid made as cells produce energy, and labs use it to check whether tissues are getting enough oxygen.",
  // https://www.testing.com/tests/serum-free-light-chains/
  "Lambda Free Light Chain":
    "Lambda Free Light Chain measures free lambda light chains, pieces of antibodies, and labs use it to check antibody-making plasma cells.",
  // https://pubmed.ncbi.nlm.nih.gov/35963811/
  "Large Unstained Cells (LUC)":
    "Large Unstained Cells (LUC) counts larger white cells that a blood analyser cannot sort into usual types, and labs use it to decide whether a closer look helps.",
  // https://www.testing.com/tests/lead/
  "Lead (Blood)":
    "Lead (Blood) measures the amount of lead currently in the blood, and labs use it to check for harmful exposure.",
  // https://www.testing.com/tests/leptin/
  "Leptin":
    "Leptin measures a hormone made by fat cells that helps signal fullness, and labs use it to check appetite and energy regulation.",
  // https://pubmed.ncbi.nlm.nih.gov/29267717/
  "Leptospira IgM":
    "Leptospira IgM measures early antibodies to Leptospira bacteria, and labs use it to check for recent exposure.",
  // https://www.testing.com/tests/therapeutic-drug-monitoring/
  "Levetiracetam":
    "Levetiracetam measures the level of levetiracetam in the blood, and labs use it to check how much of the medicine is present.",
  // https://www.testing.com/tests/lipase/
  "Lipase":
    "Lipase measures a fat-digesting enzyme made by the pancreas, and labs use it mainly to check the pancreas.",
  // https://www.testing.com/tests/lithium/
  "Lithium":
    "Lithium measures the level of lithium in the blood, and labs use it to check that the amount stays in a safe, useful range.",
  // https://pubmed.ncbi.nlm.nih.gov/16938590/
  "Lp-PLA2":
    "Lp-PLA2 measures an enzyme linked to inflammation in blood vessels, and doctors use it alongside other results in assessing heart health.",
  // https://www.testing.com/tests/lupus-anticoagulant-testing/
  "Lupus Anticoagulant":
    "Lupus Anticoagulant looks for antibodies that affect blood clotting tests, and labs use it to help assess unexplained clots or pregnancy loss.",
  // https://www.testing.com/tests/lyme-disease-titers-test/
  "Lyme Disease Antibody":
    "Lyme Disease Antibody measures antibodies to the tick-borne Lyme bacteria, and labs use it to check for exposure.",
  // https://www.testing.com/tests/protein-electrophoresis-immunofixation-electrophoresis/
  "M-Spike (Monoclonal Band)":
    "M-Spike (Monoclonal Band) measures a single, identical antibody protein showing as a band, and labs use it to check antibody-making plasma cells.",
  // https://www.testing.com/tests/macroprolactin/
  "Macroprolactin":
    "Macroprolactin separates a large, mostly inactive form of prolactin, and labs use it to check how much of a prolactin result is active.",
  // https://www.testing.com/tests/manganese-blood-test/
  "Manganese":
    "Manganese measures manganese in whole blood, and labs use it to check for overexposure or problems clearing it.",
  // https://www.testing.com/tests/measles-igg-immunity-test/
  "Measles IgG":
    "Measles IgG measures longer-lasting antibodies to measles virus, and labs use it to check immunity.",
  // https://pubmed.ncbi.nlm.nih.gov/37742157/
  "Mentzer Index":
    "Mentzer Index is calculated from red cell size and red cell count, and doctors use it to help tell two causes of small red cells apart.",
  // https://www.testing.com/tests/mercury/
  "Mercury":
    "Mercury measures mercury in blood or urine, and labs use it to check for harmful exposure.",
  // https://www.testing.com/tests/therapeutic-drug-monitoring/
  "Methotrexate":
    "Methotrexate measures the level of methotrexate in the blood, and labs use it to check that it is clearing safely from the body.",
  // https://www.testing.com/tests/methylmalonic-acid/
  "Methylmalonic Acid (MMA)":
    "Methylmalonic Acid (MMA) measures a substance that builds up when vitamin B12 runs short, and labs use it to check B12 status.",
  // https://pmc.ncbi.nlm.nih.gov/articles/PMC12652069/
  "Mixed Cells (MID)":
    "Mixed Cells (MID) counts a combined group of white blood cells, mainly monocytes, eosinophils and basophils, and labs use it to check the immune cell mix.",
  // https://pubmed.ncbi.nlm.nih.gov/35026344/
  "Molybdenum":
    "Molybdenum measures the trace element molybdenum in body samples, and labs use it to check for unusual exposure.",
  // https://www.testing.com/tests/mumps-igg-immunity-test/
  "Mumps IgG":
    "Mumps IgG measures longer-lasting antibodies to mumps virus, and labs use it to check immunity.",
  // https://www.testing.com/tests/therapeutic-drug-monitoring/
  "Mycophenolic Acid":
    "Mycophenolic Acid measures the level of mycophenolic acid in the blood, and labs use it to check how much of the medicine is present.",
  // https://www.testing.com/tests/myeloperoxidase-mpo-test/
  "Myeloperoxidase (MPO)":
    "Myeloperoxidase (MPO) measures an enzyme released by white blood cells, and labs use it to check inflammation in blood vessels.",
  // https://pubmed.ncbi.nlm.nih.gov/34161115/
  "Neutrophil/Lymphocyte Ratio":
    "Neutrophil/Lymphocyte Ratio compares two types of white blood cells, and doctors use it as a general indicator of stress or inflammation in the body.",
  // https://pubmed.ncbi.nlm.nih.gov/37276284/
  "Nickel":
    "Nickel measures the metal nickel in body samples, and labs use it to check for excessive exposure.",
  // https://www.testing.com/tests/semen-analysis/
  "Normal Morphology":
    "Normal Morphology measures the share of sperm with a typical shape, and labs use it as part of checking male fertility.",
  // https://www.testing.com/tests/plasma-free-metanephrines/
  "Normetanephrine":
    "Normetanephrine measures a breakdown product of the hormone noradrenaline, and labs use it to help find rare hormone-releasing tumours.",
  // https://www.testing.com/tests/omegacheck-test/
  "Omega-3 Index":
    "Omega-3 Index measures omega-3 fatty acid levels in blood, and labs use it to check this part of diet and heart health.",
  // https://www.testing.com/tests/osteocalcin-test/
  "Osteocalcin":
    "Osteocalcin measures a protein made by bone-building cells, and labs use it to check how actively bone is being formed.",
  // https://www.testing.com/tests/ova-and-parasite-exam/
  "Ova & Cysts":
    "Ova & Cysts looks for parasite eggs and cysts in stool under a microscope, and labs use it to check for gut parasites.",
  // https://www.testing.com/tests/blood-gases/
  "Oxygen Saturation (SaO2)":
    "Oxygen Saturation (SaO2) measures how much of the haemoglobin in arterial blood is carrying oxygen, and labs use it to check breathing and oxygen supply.",
  // https://www.testing.com/tests/p1np-test/
  "P1NP":
    "P1NP measures a piece left over when new bone collagen is made, and labs use it to check bone formation.",
  // https://www.testing.com/tests/des-gamma-carboxy-prothrombin-dcp/
  "PIVKA-II":
    "PIVKA-II measures an abnormal form of a clotting protein made by the liver, and labs use it to follow certain liver tumours during treatment.",
  // https://www.testing.com/tests/psa-free-to-total-ratio-test/
  "PSA Ratio (Free/Total)":
    "PSA Ratio (Free/Total) compares unbound PSA with total PSA, and doctors use it alongside other results to assess the prostate.",
  // https://www.testing.com/tests/acetaminophen/
  "Paracetamol Level":
    "Paracetamol Level measures the amount of paracetamol in the blood, and labs use it after possible overdose to check the risk to the liver.",
  // https://www.testing.com/tests/therapeutic-drug-monitoring/
  "Phenobarbitone":
    "Phenobarbitone measures the level of phenobarbitone in the blood, and labs use it to check that the amount stays in the intended range.",
  // https://www.testing.com/tests/therapeutic-drug-monitoring/
  "Phenytoin":
    "Phenytoin measures the level of phenytoin in the blood, and labs use it to check that the amount stays in the intended range.",
  // https://www.testing.com/tests/alcohol-blood-test/
  "Phosphatidylethanol (PEth)":
    "Phosphatidylethanol (PEth) measures a substance formed in blood when alcohol is present, and labs use it to check how much alcohol has been used recently.",
  // https://pubmed.ncbi.nlm.nih.gov/37284279/
  "PlGF (Placental Growth Factor)":
    "PlGF (Placental Growth Factor) measures a protein made by the placenta, and labs use it in pregnancy to check how the placenta is working.",
  // https://www.testing.com/tests/plasma-free-metanephrines/
  "Plasma Metanephrines":
    "Plasma Metanephrines measures breakdown products of adrenaline-type hormones, and labs use it to help find rare tumours that release these hormones.",
  // https://pubmed.ncbi.nlm.nih.gov/30085505/
  "Plasma Viscosity":
    "Plasma Viscosity measures how thick the liquid part of blood is, and labs use it to check changes in blood proteins.",
  // https://pubmed.ncbi.nlm.nih.gov/40104479/
  "Platelet Large Cell Count (P-LCC)":
    "Platelet Large Cell Count (P-LCC) counts the larger platelets in blood, and labs use it as extra detail about platelet size.",
  // https://pubmed.ncbi.nlm.nih.gov/36111813/
  "Platelet Large Cell Ratio (P-LCR)":
    "Platelet Large Cell Ratio (P-LCR) shows the share of larger platelets, which relates to platelet maturity, and labs use it as extra detail about platelets.",
  // https://pubmed.ncbi.nlm.nih.gov/33475270/
  // https://pubmed.ncbi.nlm.nih.gov/38861622/
  "Plateletcrit (PCT)":
    "Plateletcrit (PCT) shows the share of blood volume taken up by platelets, and labs use it with other platelet measures to check platelets.",
  // https://www.testing.com/tests/insulin-response-to-glucose-2-specimens/
  "Post-Prandial Insulin":
    "Post-Prandial Insulin measures insulin after food or a glucose drink, and labs use it to check how the pancreas responds to sugar.",
  // https://www.testing.com/tests/prealbumin/
  "Prealbumin":
    "Prealbumin measures a protein made by the liver that changes quickly, and labs have used it to help check nutritional status.",
  // https://www.testing.com/tests/pregnenolone/
  "Pregnenolone":
    "Pregnenolone measures a hormone from which other steroid hormones are made, and labs use it to check hormone production.",
  // https://pubmed.ncbi.nlm.nih.gov/29238236/
  "ProGRP":
    "ProGRP measures a protein released by certain nerve-like cells, and doctors use it as a tumour marker when assessing and following lung tumours.",
  // https://www.testing.com/tests/semen-analysis/
  "Progressive Motility":
    "Progressive Motility measures the share of sperm swimming forward, and labs use it as part of checking male fertility.",
  // https://www.testing.com/tests/protein-c-and-protein-s/
  "Protein C":
    "Protein C measures a protein that helps stop excess blood clotting, and labs use it to investigate unusual clots.",
  // https://www.testing.com/tests/protein-c-and-protein-s/
  "Protein S":
    "Protein S measures a protein that works with protein C to control clotting, and labs use it to investigate unusual clots.",
  // https://www.testing.com/tests/folate-rbc-test/
  "RBC Folate":
    "RBC Folate measures folate stored inside red blood cells, and labs use it to check folate status over recent months.",
  // https://www.testing.com/tests/human-epididymis-protein-4-he4/
  "ROMA Index":
    "ROMA Index combines two blood markers and menopause status, and doctors use it to help assess a lump found in the pelvis.",
  // https://pubmed.ncbi.nlm.nih.gov/5018657/
  "Reducing Substances":
    "Reducing Substances looks for unabsorbed sugars in stool, and labs use it to check how well the gut digests and absorbs sugars.",
  // https://pubmed.ncbi.nlm.nih.gov/32014518/
  "Reticulocyte Haemoglobin (Ret-He)":
    "Reticulocyte Haemoglobin (Ret-He) measures the haemoglobin inside newly made red cells, and labs use it to check the recent iron supply for blood making.",
  // https://www.testing.com/tests/blood-typing/
  "Rh Factor":
    "Rh Factor shows whether red blood cells carry the Rh protein, and labs use it to match blood and guide pregnancy care.",
  // https://www.testing.com/tests/rheumatoid-factor-rf/
  "Rheumatoid Factor IgA":
    "Rheumatoid Factor IgA measures the IgA type of rheumatoid factor, an autoantibody, and labs use it to help assess joint and autoimmune complaints.",
  // https://www.testing.com/tests/rubella-igg-immunity-test/
  "Rubella IgG":
    "Rubella IgG measures longer-lasting antibodies to rubella virus, and labs use it to check immunity, often in pregnancy care.",
  // https://www.testing.com/tests/rubella-test/
  "Rubella IgM":
    "Rubella IgM measures early antibodies to rubella virus, and labs use it to check for recent exposure.",
  // https://pubmed.ncbi.nlm.nih.gov/29792379/
  // https://pubmed.ncbi.nlm.nih.gov/22240030/
  "S-100 Protein":
    "S-100 Protein measures a protein released by certain cells, and doctors use it mainly to follow melanoma and to look for brain cell injury.",
  // https://www.testing.com/tests/covid-19-antibody-test/
  "SARS-CoV-2 IgG":
    "SARS-CoV-2 IgG measures antibodies to the virus that causes COVID-19, and labs use it to check for past exposure.",
  // https://pubmed.ncbi.nlm.nih.gov/27762143/
  "SCC Antigen":
    "SCC Antigen measures a protein released by squamous cells, and doctors may use it as a tumour marker alongside other tests.",
  // https://www.testing.com/tests/cortisol/
  "Salivary Cortisol":
    "Salivary Cortisol measures the stress hormone cortisol in saliva, and labs use it to check how much cortisol the adrenal glands release.",
  // https://pubmed.ncbi.nlm.nih.gov/35727462/
  "Scrub Typhus IgM":
    "Scrub Typhus IgM measures early antibodies to the mite-borne scrub typhus bacteria, and labs use it to check for recent exposure.",
  // https://www.testing.com/tests/semen-analysis/
  "Semen Volume":
    "Semen Volume measures the amount of fluid in a semen sample, and labs use it as part of checking male fertility.",
  // https://www.testing.com/tests/serotonin/
  "Serotonin":
    "Serotonin measures serotonin, a chemical messenger, and labs use it to help find certain hormone-producing tumours.",
  // https://pubmed.ncbi.nlm.nih.gov/33085270/
  "Silver":
    "Silver measures the metal silver in body samples, and labs use it to check for excessive exposure.",
  // https://www.testing.com/tests/therapeutic-drug-monitoring/
  "Sirolimus":
    "Sirolimus measures the level of sirolimus in the blood, and labs use it to check that the amount stays in the intended range.",
  // https://www.testing.com/tests/sdldl/
  "Small Dense LDL":
    "Small Dense LDL measures cholesterol carried in small, dense LDL particles, and labs use it to add detail about heart health.",
  // https://pubmed.ncbi.nlm.nih.gov/26314490/
  "Soluble Transferrin Receptor":
    "Soluble Transferrin Receptor measures a receptor shed by cells that need iron, and labs use it to check the body's iron supply.",
  // https://www.testing.com/tests/semen-analysis/
  "Sperm Concentration":
    "Sperm Concentration measures the number of sperm in each millilitre of semen, and labs use it to check male fertility.",
  // https://pubmed.ncbi.nlm.nih.gov/11020458/
  "Spermatozoa (Urine)":
    "Spermatozoa (Urine) notes sperm cells seen in a urine sample, and labs record them as part of examining urine under a microscope.",
  // https://pubmed.ncbi.nlm.nih.gov/42840364/
  "Stool Consistency":
    "Stool Consistency describes how firm or loose a stool sample is, and labs use it to check bowel habits and digestion.",
  // https://www.testing.com/tests/fecal-occult-blood-test/
  "Stool Occult Blood":
    "Stool Occult Blood looks for blood in stool that cannot be seen, and labs use it to check for bleeding in the digestive tract.",
  // https://medlineplus.gov/lab-tests/white-blood-cell-wbc-in-stool/
  "Stool Pus Cells":
    "Stool Pus Cells looks for white blood cells in stool, and labs use it to check for inflammation or infection in the gut.",
  // https://pubmed.ncbi.nlm.nih.gov/5018657/
  "Stool pH":
    "Stool pH measures how acidic stool is, and labs use it with other checks to look at how sugars are absorbed.",
  // https://pubmed.ncbi.nlm.nih.gov/21432068/
  "Strontium":
    "Strontium measures the element strontium in body samples, and labs use it to check environmental exposure.",
  // https://www.testing.com/tests/treponema-pallidum-syphilis-test/
  "Syphilis Antibody":
    "Syphilis Antibody looks for antibodies to the bacterium that causes syphilis, and labs use it to check for exposure.",
  // https://www.testing.com/tests/igra-tb-test/
  "TB Interferon-Gamma (IGRA)":
    "TB Interferon-Gamma (IGRA) measures how immune cells react to tuberculosis bacteria proteins, and labs use it to check for TB infection.",
  // https://www.testing.com/tests/tmao-test/
  "TMAO":
    "TMAO measures a substance made with help from gut bacteria after certain foods, and it is studied in relation to heart health.",
  // https://www.testing.com/tests/tsh-receptor-antibody-trab-test/
  "TSH Receptor Antibody (TRAb)":
    "TSH Receptor Antibody (TRAb) measures antibodies against the thyroid's hormone signal receptor, and labs use it to check autoimmune causes of thyroid overactivity.",
  // https://www.testing.com/tests/therapeutic-drug-monitoring/
  "Tacrolimus":
    "Tacrolimus measures the level of tacrolimus in the blood, and labs use it to check that the amount stays in the intended range.",
  // https://pubmed.ncbi.nlm.nih.gov/30020612/
  "Thallium":
    "Thallium measures the metal thallium in blood or urine, and labs use it to check for harmful exposure.",
  // https://www.testing.com/tests/therapeutic-drug-monitoring/
  "Theophylline":
    "Theophylline measures the level of theophylline in the blood, and labs use it to check that the amount stays in the intended range.",
  // https://www.testing.com/tests/thrombin-time/
  "Thrombin Time":
    "Thrombin Time measures how long plasma takes to clot after thrombin is added, and labs use it to check the final clotting step.",
  // https://medlineplus.gov/lab-tests/heavy-metal-testing/
  "Tin":
    "Tin measures the metal tin in body samples, and labs use it to check for possibly harmful exposure.",
  // https://www.testing.com/tests/bile-acids-test/
  "Total Bile Acids":
    "Total Bile Acids measures bile acids in the blood, and labs use it to check how well the liver clears them.",
  // https://www.testing.com/tests/total-ige/
  "Total IgE":
    "Total IgE measures all IgE antibodies in the blood, and labs use it to check allergic-type immune activity.",
  // https://www.testing.com/tests/semen-analysis/
  "Total Motility":
    "Total Motility measures the share of sperm that are moving, and labs use it as part of checking male fertility.",
  // https://www.testing.com/tests/toxoplasmosis-testing/
  "Toxoplasma IgG":
    "Toxoplasma IgG measures longer-lasting antibodies to the Toxoplasma parasite, and labs use it to check for past exposure.",
  // https://www.testing.com/tests/toxoplasmosis-testing/
  "Toxoplasma IgM":
    "Toxoplasma IgM measures early antibodies to the Toxoplasma parasite, and labs use it to check for recent exposure.",
  // https://www.testing.com/tests/trichomoniasis-testing/
  "Trichomonas":
    "Trichomonas looks for the parasite Trichomonas vaginalis, and labs use it to check for a common sexually transmitted infection.",
  // https://pubmed.ncbi.nlm.nih.gov/39066659/
  "Triglyceride/HDL Ratio":
    "Triglyceride/HDL Ratio compares triglycerides with HDL cholesterol, and it is used to look at blood fats in relation to heart and sugar health.",
  // https://www.testing.com/tests/widal-test/
  "Typhoid IgM":
    "Typhoid IgM measures early antibodies to typhoid bacteria, and labs use it as a quick check that may need confirmation by other tests.",
  // https://medlineplus.gov/lab-tests/heavy-metal-testing/
  "Uranium":
    "Uranium measures the metal uranium in body samples, and labs use it to check for possibly harmful exposure.",
  // https://www.testing.com/tests/5-hiaa/
  "Urine 5-HIAA":
    "Urine 5-HIAA measures a breakdown product of serotonin in urine, and labs use it to help find certain hormone-producing tumours.",
  // https://www.testing.com/tests/urine-albumin-and-albumin-creatinine-ratio/
  "Urine Albumin":
    "Urine Albumin measures small amounts of the protein albumin in urine, and labs use it to check for early kidney stress.",
  // https://medlineplus.gov/ency/article/003579.htm
  "Urine Appearance":
    "Urine Appearance describes how clear or cloudy urine looks, and labs note it as part of a routine urine check.",
  // https://pubmed.ncbi.nlm.nih.gov/11020458/
  "Urine Bacteria":
    "Urine Bacteria looks for bacteria in urine, and labs use it as part of checking the urinary tract.",
  // https://pubmed.ncbi.nlm.nih.gov/3277561/
  "Urine Bile Salts":
    "Urine Bile Salts looks at bile salts passed into urine, and labs use it as an added check of the liver and bile flow.",
  // https://medlineplus.gov/lab-tests/bilirubin-in-urine/
  "Urine Bilirubin":
    "Urine Bilirubin looks for bilirubin in urine, and labs use it to check the liver and bile ducts.",
  // https://www.testing.com/tests/calcium-urine-test/
  "Urine Calcium":
    "Urine Calcium measures calcium passed into urine, and labs use it to check how the body and kidneys handle calcium.",
  // https://medlineplus.gov/ency/article/003579.htm
  "Urine Colour":
    "Urine Colour records the colour of urine, which food and medicines can change, as part of a routine urine check.",
  // https://medlineplus.gov/ency/article/003610.htm
  "Urine Creatinine":
    "Urine Creatinine measures the waste product creatinine in urine, and labs use it to check kidney function and adjust other urine results.",
  // https://medlineplus.gov/ency/article/003580.htm
  "Urine Microprotein":
    "Urine Microprotein measures small amounts of protein in urine, and labs use it to check how well the kidneys filter.",
  // https://medlineplus.gov/lab-tests/mucus-in-urine/
  "Urine Mucus":
    "Urine Mucus looks for mucus in urine under a microscope, and labs note it during a routine urine check.",
  // https://www.testing.com/tests/osmolality-and-osmolal-gap/
  "Urine Osmolality":
    "Urine Osmolality measures how concentrated urine is, and labs use it to check the body's water balance.",
  // https://medlineplus.gov/ency/article/003600.htm
  "Urine Potassium":
    "Urine Potassium measures potassium passed into urine, and labs use it to check fluid balance and kidney handling of salts.",
  // https://www.testing.com/tests/urine-protein-and-urine-protein-creatinine-ratio/
  "Urine Protein/Creatinine Ratio":
    "Urine Protein/Creatinine Ratio compares protein with creatinine in one urine sample, and labs use it to check how much protein the kidneys let through.",
  // https://medlineplus.gov/ency/article/003599.htm
  "Urine Sodium":
    "Urine Sodium measures sodium passed into urine, and labs use it to check fluid balance and kidney handling of salt.",
  // https://medlineplus.gov/ency/article/003616.htm
  "Urine Uric Acid":
    "Urine Uric Acid measures uric acid passed into urine, and labs use it to check how the body clears it, including for kidney stones.",
  // https://www.testing.com/tests/vanillylmandelic-acid-vma/
  "Urine VMA":
    "Urine VMA measures a breakdown product of adrenaline-type hormones in urine, and labs use it to help find certain hormone-releasing tumours.",
  // https://medlineplus.gov/ency/article/003425.htm
  "Urine Volume":
    "Urine Volume measures how much urine is made over a day, and labs use it to check kidney function and fluid balance.",
  // https://pubmed.ncbi.nlm.nih.gov/11020458/
  "Urine Yeast Cells":
    "Urine Yeast Cells looks for yeast in urine under a microscope, and labs use it as part of a routine urine check.",
  // https://medlineplus.gov/ency/article/003515.htm
  "VDRL":
    "VDRL looks for antibodies linked to syphilis, and labs use it as an early blood check that needs confirmation by another test.",
  // https://www.testing.com/tests/therapeutic-drug-monitoring/
  "Valproic Acid":
    "Valproic Acid measures the level of valproic acid in the blood, and labs use it to check that the amount stays in the intended range.",
  // https://pubmed.ncbi.nlm.nih.gov/8810089/
  "Vanadium":
    "Vanadium measures the trace element vanadium in blood or urine, and labs use it to check for unusual exposure.",
  // https://www.testing.com/tests/therapeutic-drug-monitoring/
  "Vancomycin (Trough)":
    "Vancomycin (Trough) measures the lowest blood level of vancomycin just before the next dose, and labs use it to check the amount in the body.",
  // https://www.testing.com/tests/varicella-titer-test/
  "Varicella-Zoster IgG":
    "Varicella-Zoster IgG measures antibodies to the chickenpox and shingles virus, and labs use it to check immunity.",
  // https://pubmed.ncbi.nlm.nih.gov/32400107/
  // https://pubmed.ncbi.nlm.nih.gov/26157295/
  "Vitality":
    "Vitality measures the share of sperm that are alive, and labs use it as an added part of checking male fertility.",
  // https://www.testing.com/tests/vitamin-b-3-blood-test/
  "Vitamin B3 (Niacin)":
    "Vitamin B3 (Niacin) measures niacin, a B vitamin, in the blood, and labs use it to check whether the body has enough.",
  // https://pubmed.ncbi.nlm.nih.gov/33085380/
  "Vitamin B5 (Pantothenic Acid)":
    "Vitamin B5 (Pantothenic Acid) measures pantothenic acid, a B vitamin needed for energy use, and labs use it to check its level.",
  // https://www.testing.com/tests/biotin/
  "Vitamin B7 (Biotin)":
    "Vitamin B7 (Biotin) measures biotin, a B vitamin, in the blood, and labs use it to check whether the body has enough for normal metabolism.",
  // https://www.testing.com/tests/vitamin-d-25-hydroxy-test/
  // https://medlineplus.gov/lab-tests/vitamin-d-test/
  "Vitamin D2":
    "Vitamin D2 measures the form of vitamin D that comes from plant sources and supplements, and labs use it to check vitamin D status.",
  // https://www.testing.com/tests/vitamin-d-25-hydroxy-test/
  // https://medlineplus.gov/lab-tests/vitamin-d-test/
  "Vitamin D3":
    "Vitamin D3 measures the form of vitamin D made in skin and found in animal foods, and labs use it to check vitamin D status.",
  // https://pubmed.ncbi.nlm.nih.gov/19128506/
  "Widal S. Paratyphi AH":
    "Widal S. Paratyphi AH measures antibodies to the H antigen of Salmonella Paratyphi A, and labs use it as limited support when checking for enteric fever.",
  // https://pubmed.ncbi.nlm.nih.gov/19128506/
  "Widal S. Paratyphi BH":
    "Widal S. Paratyphi BH measures antibodies to the H antigen of Salmonella Paratyphi B, and labs use it as limited support when checking for enteric fever.",
  // https://www.testing.com/tests/widal-test/
  // https://pubmed.ncbi.nlm.nih.gov/19128506/
  // https://pubmed.ncbi.nlm.nih.gov/17761477/
  "Widal S. Typhi H":
    "Widal S. Typhi H measures antibodies to the H (flagellar) antigen of Salmonella Typhi, and labs use it as limited support when checking for typhoid fever.",
  // https://www.testing.com/tests/widal-test/
  // https://pubmed.ncbi.nlm.nih.gov/19128506/
  // https://pubmed.ncbi.nlm.nih.gov/8787370/
  "Widal S. Typhi O":
    "Widal S. Typhi O measures antibodies to the O (body) antigen of Salmonella Typhi, and labs use it as limited support when checking for typhoid fever.",
  // https://www.testing.com/tests/antineutrophil-cytoplasmic-antibodies-anca-mpo-pr3/
  "c-ANCA (PR3)":
    "c-ANCA (PR3) measures antibodies against a white cell enzyme called proteinase three, and labs use it to help assess inflamed blood vessels.",
  // https://www.testing.com/tests/estimated-glomerular-filtration-rate-egfr/
  "eGFR (Creatinine-Cystatin C)":
    "eGFR (Creatinine-Cystatin C) is an estimate of kidney filtering calculated from creatinine and cystatin C, and labs use it to check kidney function.",
  // https://www.testing.com/tests/cystatin-c/
  "eGFR (Cystatin C)":
    "eGFR (Cystatin C) is an estimate of kidney filtering calculated from the protein cystatin C, and labs use it to check kidney function.",
  // https://www.testing.com/tests/antineutrophil-cytoplasmic-antibodies-anca-mpo-pr3/
  "p-ANCA (MPO)":
    "p-ANCA (MPO) measures antibodies against the white cell enzyme myeloperoxidase, and labs use it to help assess inflamed blood vessels.",
  // https://www.testing.com/tests/blood-gases/
  "pCO2":
    "pCO2 measures the carbon dioxide level in blood, and labs use it to check breathing and acid and base balance.",
  // https://www.testing.com/tests/blood-gases/
  "pO2":
    "pO2 measures the oxygen level in blood, and labs use it to check how well the lungs move oxygen into the body.",
  // https://pubmed.ncbi.nlm.nih.gov/34915395/
  "sFlt-1/PlGF Ratio":
    "sFlt-1/PlGF Ratio compares two placenta-related proteins in pregnancy, and doctors use it to help assess the chance of pre-eclampsia.",
};

/** Exact-name lookup. Null when there is no curated sentence for this test. */
export function curatedOneLinerFor(name: string | null | undefined): string | null {
  const key = (name ?? "").trim();
  return Object.prototype.hasOwnProperty.call(CURATED_ONE_LINERS, key) ? CURATED_ONE_LINERS[key] : null;
}
