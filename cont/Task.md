# Task : 1 : 23-11-26
We need to build an Admin dashboard using Filament PHP v3+ (Bilingual EN/BN).
In admin dashboard, just design the admin dashboard page in private folder. we just work with the design. after that we will design the database step by step (work later). 

Right now we need a nice admin dashboard where admin will login with admin mail and password. in the admin dashboard we need to implement the project list first. 

in the project list, admin will post the project and that will be shown in the projects list regards to project page.
in the project post section admin will  post those following things : 
0. Sl no. 
1. Project Name (it will be long text and with localization of Bangla and English language So we will store it as json file in the database where in the json file ProjectName[en] and ProjectName[bn] will be stored)
2. Location (Normal text about the location with localization of bn en So we will also use json file in the database to store location[en] location[bn], that location will also used in the footprint map)
3. Development Partner (it will be long text and with localization of Bangla and English language So we will store it as json file in the database where in the json file Partner[en] and Partner[bn] will be stored)
4. Start Date	(date with localization en bn. So will also use json file here)
5. Budget	(The budget is in $ right now, So we will keep it as it is, implement this like Budget[en] and Budget[bn] will be stored in the json file of the database.)
6. Status (drop down binary check mark with the options of Ongoing and Completed)
7. for the individual project Page we need a cover image.
8. Project Description.
9. Gallery Images. 

For admin dashboaard login use the credentials stored in the deployment secrets (see ADMIN_PASSWORD in .env). Do not record the password in this file.

So implement the task and give me live admin mail and password. 


# Task : 2 : 25-11-26
1. in the admin dashboard we need to remove the dashboad banner.
2. also remove the text Portfolio overview. and keep it as "Overview". also keep the statistics. 
4. Create a new page in the admin. named Development partner. also make the database that we need for it. in the Development partner page, admin will add and edit and delete partner. in the partner field the input will be Development partner Name[en], Development partner[bn], logo image. those Development partner name will be also be a json file in the database where the en and bn will be stored. make the system just like we add projects in the admin/projects page. So that we can use the same system here. the Development partners page will be the first option on the admin dashboard left nav bar under the content. So the serial should be Development partner, Projects, Settings.
5. for more then one sql querry use database transactions and try catch method.
6. In the statistics replace the Gallary Photos cards and make it Development partners.
7. In the project create form the Development partners should be drop down by using the Development partners list. that will show in the drop down list in the create project Development partner field. So implement it like that also add the Development partners list in the database form the word file in the docs folder.


# Task : 3 : 01-12-26
1. In the main public page, I want to make the News and Events section functional. where admin can post the news and events from the admin dashboard. after that will be apear in the main public page where the design will be look like as it is right now. we need a public News and Events page also a admin post-news page. So we have already a news page in the public site, we just need to update it with a nice design. inspect the demo news heading and the information then indentify which items and things we need to input to post a news. admin will post the news from the admin dashboard with the Heading, Duration, Date (will be post automatically), Image. under every news that will open that news page. N.B. : for more then one sql querry use database transactions and try catch method.

2. inspect the main public team page and I want to fix it and make it dynamic.
first of all there will be one team page blade. in the team page we can filter it as Executive member and Team member. in the admin dashboard there will be section for update team information where admin can select the catagory as Executive or team. under that admin can upload Team member Name, Degisnation, pp size image. same for executive member.
and then those team info will be apear in the team page filtered by catagory. so the page link will be like http://192.168.50.20:8000/team -> catagory?= team or executive. 
So implement this feature for add team members in the website.

# Task : 4 : 02-12-26
1. I want to fix the system of order the serial of the Team/Executive Members, Development Partners, News and events from the admin dashbord, So that the sorted list will be follow in the public page and we can sort the list by drag and drop.
So make the system that, admin can drag and drop the serial in the team member table, development partners table and news and events list table. So that sort will be in the public page. and we did not need the order serial and the order number. So remove the order system in the team/executive member table. we will just use the drag and drop sorting system to sort them manually customization. also for the news and events the manual sort should be follow the main page news and events list. so that the serial should be show globally.

2. As far we have added Development Partners Logo and the name in the development partner list in the admin dashbord. that Development partners logo should be shown in the [Networks and Partners] section of the main index page. the text shown ""Networks and Partners"" should be replaced by the text "Development Partners" and the logo marque design should follow the current design in the Networks and Partners section. the development partners logo should be fetched from the Development partner list. In the Other hand we need to add a short description about individual development partners. So add a input section in the Edit Development Partner admin side so that admin can add some short description about the Development Partner under the logo section. that Development and Partners will be shown in the Partner Page.. So in the Partner page the heading text "Membership and Networks" should be replaced by the text "Development and Partners" and the partners card design should be as it is, just add somne hover animnation on it. the logo and the name should be fetched from the Development and partners list and place it nicely just like the page design follow. the drag and drop sorting system should be follw the serial in the development and partner page and the logo marquee in the index page also should be use this sequence according to the admin partner list table. also fill up the logo of the development partner from the partner page and upload it to the database, the development partner details should be shown in the partner page mainly. and admin will add it under the logo section.

3. We need a new table in the database for this website. the table name will be featuredItems So that we can edit and add website content from the admin dashboard..! Currently what you will do, you will make a new page in the admin dashboard named Featured Items where in the page those section will be there : 
- Number of hero contents : that will be the number of hero contents that will be added by admin, and then he will upload the contents.
- div-hero-content : admin can upload the images according to the number of hero contents that will be shown in the div-hero-section hero carosoul image. 
- h2 Header Titile : That will be known as Header Text where admin will add or edit this heading and that will be shown in the main index page in the place of the h2.hero.title
- p hero-desc : that will be known as short descrition where admin can add or edit this sub heading paragraph and that will be shown in the main index page in the place of the p.hero-desc 
- Add a small input section to input the number of Beneficiaries, Species Consercation, Covered District in text so that will be shown in the index main page.
make the Projects and Live impacted number dynamic in our reach section where admin can input those values from the admin featured item page. the number of project must be fetched from the total number of project entered in the website. Also use the nacom_news_events_editorial_grid_specification.md file to redesign the News page again. and make the design compact and oriented.

4. fill the Featured Items information according to the current site info, then keep the info in the admin dashbord featured items page so that we can see which and how much contents are in the index main page. also for all the site information the news page and all the pages info should be filled according to the site page info in the admin dashbord news and event page.

5. we should work on the Thematic Area section of the index main page and also the thematic page of the website. where the admin will add the Thematic Area section from the admin dashboard where that informations will be added in the main index page. So mainly my target is that : 
- Make an other section under the featured items in admin dashboard named "Thematic Area" 
- In the thametic area section where admin will create new tags with a tagname, small logo and an image. those tags will be shown in the main index page with the same design and uploaded logo and dynamic image. the design should be same as it is right now.


# Task : 5 : 03-12-26
1. In the admin dashboard page kindly change the collapse sidebar icon and make it hamburger Icon so that not be confussing. and also make the hamnburger sidebar icon interactive animated just like the collapse side bar need to.

2. In the admin dashboard featured item page the Hero content of the Hero carousel should be collapse all enable by default. right now it always shows the Hero content in Expanded So kindly fix it. also on the collapse and expand of the hero content of that page, make it interactive and aniumated. right now its looks so flat and I didnot want that.

3. In the admin dashboard fix all the [+New] action button color. right now the + sign is showing black in the light mode and showing white in the dark mode. moreover the word [New] is showing as white in 2 mode. So fix the color that should not blend with the button background color, So make the text and the (+) sign white color for light and dark mode. also from the top nav bar remove the word "Language" and keep the language switcher toggle button as it is. and make all the buttons and section interactive and hover animation, when we click on the top nav bar admin profile image then it will show the option to logout and dark / light mode. make it as when admin hover on the profile image then it will also show this option as it shows after clicking.. basically I want to make it as interactive as possible.

4. In the Public Team page we can see that here is a tab section after the Team/Executive Heading that is nav.team-filter. kindly remove this tab as we did not need this tab section. we will open the team and executive member page from the normal system. 

5. In the Public Page, Add a Resources Page which will be contain the resources of the Publications, Documents and IEC material. admin can upload the resources from the admin dashboard So we also need a new page in the admin dashboard for upload those resources accordingly.. for the resource page design read the DESIGN.md file and create the resource page, in the resource page there should be a filter by catagory just like we have added for team and executive in the team page. the catagory should be in 3 types : Publications, Documents and IEC material and every catarory can contain a Name heading, File(Can be image, pdf anything), Thumbnail image, download resource button, description of the resource. those should be entered from the admin dashboard. So after the featured Items of the left nav bar make an other page named resources. where admin will be add those resource using the catagory.
those files can be pdf or image and descriptions should be in json as we have to store bangla and english text on there. 

6. In those new resource preview page redesign the /convention page where you can see there is a thumbnail, a heading of the resource topic, short description, download button, and a file-pdf viewer/reader. So redesign the individual resource page using the docs/nacom_news_events_grid_specification.md design file. 

7. upload the demo resource on the resource page from the static pages assets. those data value can be editable so that I can see the thumbnail and the pdf/image file in the edit resource options. also make the thumbnail upload box compact So that should look good, right now it showing so big and not look good enought. SO kindly fix it and also make it minimal according to the container size and keep the ratio 3:4 of the thumbnail upload box preview. in the resources list table of admin dashboard, make it manually sortable that we have implement for team member table. implement the drag and drop sorting system there.
then keep the public resources page pdf preview canvas 3:4 so that will looks compact and nice.

8. Polish the updated Publication / Resource Detail page (`convention.html` / `publication.html` and `assets/css/publicaton.css` / `style.css`) to fix the remaining PDF zoom framing, 2-vs-3 column grid gap in "More publications & resources" :

8-1. **Make the Embedded PDF Fill the Reader Width (`#view=FitH`):**
   - Update the PDF `<iframe>` / `<embed>` `src` attribute to append `#view=FitH&toolbar=1` (e.g., `src="assets/pdf/Convention-on-International-Trade-in-Endangered-Species-CITES-A-Handbook-for-Bangladesh.pdf#view=FitH"`).
   - Set the viewer container to `width: 100%; height: 840px; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; background: #323639;` so the document pages span the full width of the reader without wide dark-gray sidebars or bottom cropping.
   - Add `margin-top: 12px;` to the helper note (`The reader may take a moment to load the PDF`) below the iframe so it has clean breathing room.

8-2. **Fix the Empty Right Slot in "More publications & resources":**
   - Either populate **3 related publication cards** to fill the 3-column grid evenly, OR update the grid CSS to `grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 24px;` so 2 cards expand symmetrically across the full container width without leaving an empty third column on the right.
   - Ensure each related card has consistent padding (`20px 24px`), a subtle hover lift (`transition: transform 0.2s ease, box-shadow 0.2s ease;`), and aligned bottom `View resource →` links.

8-3. **Polish Navbar Active State & Toggle Spacing:**
   - Mark `Resources` as active (`color: #1b4d3e; font-weight: 700;`) on publication/convention/document/IEC detail pages.
   - Add `gap: 12px;` between the `ENG / বাং` language pill and the dark-mode toggle button.

8-4. **Balance the 3-Column Footer Grid:**
   - Update the desktop footer container to `display: grid; grid-template-columns: 1.4fr 0.9fr 1.2fr; gap: 48px;` so the brand description, Quick Links, and Contact Us columns are evenly distributed without an overly wide empty gap on the left.

9. Now we want to work on the featured item table. in the featured Item page of the admin dashboard, add a new container that will hold the information of the About page section. Currently we have an about page in our website. using the design skill and unslop make the about page more creative and interactive, and keep the contents as it is.
after design the about page we will add a new container in the featured item page where admin can rewrite and edit the contents of the about page, where admin can post : 
- Background [Heading+Content] + left Image
- Mission  [Heading+Content] Vision [Heading+Content] + right image
- Objective [Heading+Content] + image
allthough those content text should be markdown text, and in the about page those markdown will be rendered and shown as we will complete the design. So implement this system for about page in the featured item admin dashboard page. N.B. : for more then one sql querry use database transactions and try catch method.

10. Make the long text system of the full website should be markdown and rich text. So in those pages : 
- Project description should be markdown and the project page should be render the markdown in the project page description section.
- News details/ description should be markdown and the news page should be render the markdown in the news page description section.
- in featured item's Background copy and Objectives copy* should be markdown and those markdown text should be rendered in the about page.
make all the markdown text editor with the markdown icon only buttons like heading, subheading, quotes, bold, underline etc. As admin can annocate the description text in the text box for markdown file. those markdown should be store in the database in the featured items table.


# Task : 6 : 05-12-26
you have some design task : 
1. In the top nav bar of the website kindly remove the yellow border from the language toggle button.
2. In the At a glance section img.img-front kindly make the 2nd landscape image leaf shape just like the first image and also remove the white border from that 2nd image.
3. In the Thematic Area Section the logo background colors are not showing well we have to fix those logo background color. So for the light mode, make the logo color white and the circle filled background color green just like the website theme. and for the dark mode make the make it also like that color.
4. In the about us page make the Heading ABOUT text width same as the about-masthead__line text width. So that the heading text will look compact in the width and resize the heading according to the width.

# Task : 7 : 07-12-26
1. As we have almost completed our website. So there is some Additional features that we want to add in the team member system. right now admin will go to the admin dashboard and add the executive and team members according to the name and images. I want to make this system more efficient. when user go to the team or executive member page then the team page will show according to the catagory and when user click on the cards of the member then the popup open and show the member details in a member details popup modal. in the modal there will be a nice profile card, where that will show the member name, Designation, a markdown rendered Description and in the left top of the modal the profile image of that member. So for entry those data in the admin dashboard we need to add the markdown text system in the team member edit/create page. Inspect the pasted image and you will see the placement of those objects that I want to place. in the marked red square shape place the upload image box here with image preview. in the green marked box there will be the markdown editor (Description) with toolbar that we have already added in our previous work. in the right side of the markdown editor there will be the preview of that markdown. So that admin can see the markdown render live. Also that should be saved in the database in a json file for english and bangla language. So implement this core system then we will work on the preview design of the modal. 

2. In the team page make the team/executive member cards like Name then degisnation. right now the cards are showing that in Designation then name which is wrong actually. So fix it and also change it for the team profile modal also. and fix the image shape of the modal, that have to be square, not like the long portrait, and also fix the upload image preview box of admin dashboard team page. that should be like as it that I have shown in the pasted image, not like the ractengular shape.

3. make the degisnation tags text color white, right now the black text in the green tag background is not looking good. So fix it and make the designation text color white. then fix it also for dark mode. fix the member cards color for the dark mode. right now they are showing full back card in dark mode. the tag background color should be the green color of the nacom theme green contrast. So match the color issue. Also in the admin dashboard team update page make the upload image modal compact, right now that is not looking good in this shape and placement. kindly fix it make it looks good.

4. Implement a complete, production-ready **Careers & Job Application System** for the NACOM website (Laravel 13 + Filament v3+ Admin Panel + Blade frontend) modeled on the layout, hierarchy, and UX of the attached JAAGO Foundation Careers reference screenshot while matching NACOM's existing brand identity (`#1b4d3e` deep forest green, `#2e7d67` sage green, `#f4f8f6` soft mint tint, clean `#ffffff` cards, `#e2e8f0` slate borders, `Myriad Pro` / system sans typography). try to follow DESIGN.md FIle.

---

### 1. Database Migrations (`database/migrations/`)
Create two normalized tables with proper indexing and foreign-key constraints:

#### A. `create_careers_table`
- `id` (`bigIncrements`)
- `job_code` (`string`, unique — e.g., `NACOM-2026-001`, representing **JobID**)
- `slug` (`string`, unique)
- `title` (`string` — **Job Title**)
- `subtitle` (`string`, nullable — **Subtitle / Project or Unit Tag**)
- `category` (`string` — **Category**, e.g., `Conservation & Ecology`, `Climate Policy`, `Project Management`, `Finance & Admin`, `Consultancy`)
- `location` (`string` — **Location**, e.g., `Dhaka HQ`, `Cox's Bazar`, `Chapai Nawabganj`)
- `salary_range` (`string`, nullable — **Salary Range**, e.g., `BDT 65,000 – 80,000` or `Negotiable`)
- `description` (`longText` — **Description (Markdown)**)
- `employee_type` (`string` — **Employee Type**: `Full-time`, `Contractual`, `Part-time`, `Consultancy`, `Internship`)
- `office_hour` (`string`, nullable — **Office Hour**, e.g., `9:00 AM – 5:00 PM`)
- `working_days` (`string`, nullable — **Working Days**, e.g., `Sunday – Thursday`)
- `experience` (`string` — **Experience**, e.g., `Minimum 3–5 years in environmental/NGO sector`)
- `edu_qualifications` (`text` — **Edu Qualifications**, e.g., `M.Sc. in Environmental Science, Zoology, or related discipline`)
- `custom_questions` (`json`, nullable — Admin-defined screening questions per job post: `[{"question": "...", "type": "text|textarea|yes_no", "required": true}]`)
- `deadline` (`date`, nullable — Application closing date)
- `is_published` (`boolean`, default `true`)
- `timestamps`

#### B. `create_job_applications_table`
- `id` (`bigIncrements`)
- `career_id` (`foreignId('career_id')->constrained('careers')->cascadeOnDelete()`)
- `applicant_name` (`string` — **Applicant Name**)
- `email` (`string`, index — **Email**)
- `phone` (`string` — **Phone**)
- `gender` (`string` — **Gender**: `Male`, `Female`, `Other`, `Prefer not to say`)
- `current_location` (`string` — **Current Location**)
- `custom_answers` (`json`, nullable — Stores key-value pairs of the applicant's answers to `career.custom_questions`)
- `resume_path` (`string` — **Resume (File upload)** stored in private disk `storage/app/private/resumes/`)
- `linkedin_profile` (`string`, nullable — **LinkedIn Profile** URL)
- `status` (`string`, default `'pending'` — `pending`, `shortlisted`, `interview`, `rejected`, `hired`)
- `admin_notes` (`text`, nullable)
- `timestamps`

---

### 2. Eloquent Models & Secure File Disk (`app/Models/`)
- **`Career` Model:**
  - `$fillable` for all columns; `$casts = ['custom_questions' => 'array', 'deadline' => 'date', 'is_published' => 'boolean']`.
  - Auto-generate unique `slug` from `title` + `job_code` on saving if blank.
  - `applications()` `hasMany(JobApplication::class)` relationship.
  - `scopeActive($query)`: filters `where('is_published', true)` and `(whereNull('deadline')->orWhereDate('deadline', '>=', now()))`.
- **`JobApplication` Model:**
  - `$fillable` for all columns; `$casts = ['custom_answers' => 'array']`.
  - `career()` `belongsTo(Career::class)` relationship.
- **Filesystem (`config/filesystems.php`):**
  - Ensure a `'private'` local disk (`storage_path('app/private')`) is configured so uploaded resumes are never publicly guessable via URL, and add a protected admin download route (`GET /admin/applications/{application}/resume`) behind Filament `auth` middleware.

---

### 3. Admin Dashboard (`app/Filament/Resources/`)
Create `CareerResource` and `ApplicationsRelationManager` (plus an optional standalone `JobApplicationResource` if helpful):
- **Navigation Placement:**
  - Set `$navigationLabel = 'Careers'`, `$navigationIcon = 'heroicon-o-briefcase'`, and configure `$navigationSort` so **Careers** appears immediately after **News and Events** in the Filament sidebar.
  - Add a navigation badge displaying the count of active job circulars (or pending applications).
- **`CareerResource` Form Schema:**
  - **Section 1 — Circular Overview:** `job_code` (JobID, required, unique), `title` (Job Title, required), `subtitle` (Subtitle), `category` (Select/TextInput with common NACOM categories), `location` (Location), `deadline` (DatePicker), `is_published` (Toggle, default true).
  - **Section 2 — Role Terms & Schedule:** `employee_type` (Select: `Full-time`, `Contractual`, `Part-time`, `Consultancy`, `Internship`), `salary_range`, `office_hour`, `working_days`.
  - **Section 3 — Qualifications & Description:** `experience`, `edu_qualifications` (Textarea), and `description` using Filament's `MarkdownEditor` (`Forms\Components\MarkdownEditor::make('description')->required()->columnSpanFull()`).
  - **Section 4 — Custom Screening Questions (`Repeater`):**
    - `Forms\Components\Repeater::make('custom_questions')` allowing admin to add custom questions per circular with `question` (TextInput), `type` (Select: `Short Text`, `Paragraph`, `Yes / No`), and `required` (Toggle).
- **`CareerResource` Table:**
  - Columns: `job_code`, `title`, `category`, `employee_type` (badge), `location`, `applications_count` (`counts('applications')` badge), `deadline` (date), `is_published` (`IconColumn::make('is_published')->boolean()`).
  - Filters: `category`, `employee_type`, `is_published`.
- **Applicant Inspection (`ApplicationsRelationManager` on `CareerResource`):**
  - Lists all applicants for that circular: `applicant_name`, `email`, `phone`, `gender`, `current_location`, `status` (SelectColumn or colored BadgeColumn: `pending`, `shortlisted`, `interview`, `rejected`, `hired`), `created_at` (Applied Date).
  - **Row Actions:**
    - **View Details Modal/Infolist:** Displays full applicant profile, clickable **LinkedIn Profile** link (`openUrlInNewTab()`), formatted **Custom Question & Answer** pairs, and editable `admin_notes`.
    - **Download Resume Action:** Streams/downloads the PDF/DOCX file from the private disk.
    - **Filter by Status / Gender / Location** and CSV export action.

---

### 4. Public Routes, Controller & Blade Views (`routes/web.php`, `app/Http/Controllers/CareerController.php`, `resources/views/careers/`)
Use NACOM's existing master layout (`@extends('layouts.app')`) and update the site header/footer navigation to include a **Careers** link (e.g., in the navbar / `About Us ▾` dropdown and footer `Quick Links`).

#### A. Routes
- `GET /careers` -> `CareerController@index` (`careers.index`)
- `GET /careers/{career:slug}` -> `CareerController@show` (`careers.show`)
- `POST /careers/{career:slug}/apply` -> `CareerController@apply` (`careers.apply`) with rate limiting (`throttle:6,1`)

#### B. Public Careers Listing Page (`resources/views/careers/index.blade.php`) — Modeled on JAAGO Reference Screenshot
- **Hero Section:** Clean editorial banner (`CAREERS AT NACOM`) with mission-driven headline, short intro inviting conservation/development professionals to apply, and live open-positions counter badge.
- **Filter Bar:** Interactive filter form/pills for **Category**, **Employee Type**, **Location**, and keyword search (`GET` query params with instant reset button).
- **Career Circular Cards Grid (`grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 24px;`):**
  - Modeled directly on the attached `jaago.com.bd/careers` cards:
    - Top row: **Category** pill badge (`#eef5f1` background, `#1b4d3e` text) + **Employee Type** pill (`Full-time`, `Contractual`, etc.) + subtle `JobID` tag.
    - Body: Bold **Job Title**, **Subtitle**, brief summary/experience line, and metadata icons for **Location** and **Deadline** (e.g., `Apply by 30 Dec 2026`).
    - Card Footer: Full-width or right-aligned **"View Circular →"** button (`#1b4d3e`) linking to `route('careers.show', $career->slug)`.
  - **Empty State:** Clean centered card when no active circulars match filters, inviting candidates to check back later.

#### C. Single Job Circular & Application Page (`resources/views/careers/show.blade.php`)
- **Breadcrumb:** `← Back to All Careers`
- **Header & Quick-Fact Specification Card:**
  - Displays `JobID`, `Job Title`, `Subtitle`, `Category` badge, `Employee Type` badge, and a structured 2-row specification grid showing:
    1. **Location**
    2. **Salary Range**
    3. **Office Hour**
    4. **Working Days**
    5. **Experience**
    6. **Educational Qualifications**
    7. **Application Deadline**
- **Job Description (Markdown Rendered):**
  - Render `$career->description` cleanly using `{!! \Illuminate\Support\Str::markdown($career->description, ['html_input' => 'strip', 'allow_unsafe_links' => false]) !!}` with well-styled typography for headings, bullet lists, and paragraphs.
- **Online Application Form (`#apply-form`):**
  - Clean, accessible card directly below the circular description with validation error display and success alert banner:
    - **Applicant Name** (`text`, required)
    - **Email** (`email`, required)
    - **Phone** (`tel`, required)
    - **Gender** (`select`: Male, Female, Other, Prefer not to say, required)
    - **Current Location** (`text`, required)
    - **LinkedIn Profile** (`url`, optional, placeholder `https://linkedin.com/in/...`)
    - **Resume Upload** (`file`, required, `accept=".pdf,.doc,.docx"`, max `5MB`, helper text showing allowed formats & max size)
    - **Dynamic Custom Questions:** Loop through `$career->custom_questions ?? []` and render the exact input type (`text`, `textarea`, or `yes_no` radio/select) with `required` enforcement if marked required by the admin.
  - **Controller Validation (`CareerController@apply`):**
    - Validate all fields (`mimes:pdf,doc,docx|max:5120`), prevent duplicate applications from the same `email` for the same `career_id` with a friendly error message, store the uploaded resume on the `private` disk (`resumes/{career_id}/...`), save `custom_answers` mapped cleanly as `[["question" => ..., "answer" => ...]]`, and redirect back with a confirmation flash message.

---

### 5. Seeder & Verification
- Create a `CareerSeeder` with 3 realistic NACOM job circulars (e.g., *Project Manager – PROAACT Project*, *Field Research Associate – Coastal Biodiversity*, *Finance & Admin Officer*) including Markdown descriptions and custom screening questions so the public `/careers` page and `/admin` panel can be tested immediately.
- Ensure full responsiveness across desktop (`1440px`), tablet (`768px`), and mobile (`375px`), plus clean bilingual (`ENG` / `বাং`) label compatibility in the shared layout.

8. kindly change the serial of the options in the admin dashboard left nav bar:
- Dashboard
Under Content:
- Team Members
- Development Partners
- Projects
- Careers
- News and Events
- Thematic Area
- Resources
- Featured Items
- Settings

9. Implement Static Raw Data in the main website : 
- Inspect the pasted image and fix the live stats section of the index page. also refactor the database to input those sections. right now those sections have : Projects, Beneficiaries, Species Consercation, Covered District. I want to refactor them as well as the database and add those sections : Experience in Conservation, Community-Based Organizations, Total Projects, Ongoing Projects, Geographical Experience. Those sections should be compact as in the screenshot those sections are not compact and showing in 2 lines. So kindly fix it and make it compact and also refactor those section in the database.
- In the index page, Nacom At a Glance section replace the heading "Nature Conservation Management (NACOM) is the pioneer, non-government, pro-environment organization in Bangladesh, founded in 1987." and add this text "Founded in 1987, Nature Conservation Management (NACOM) is Bangladesh’s pioneer non-profit environmental organization and recipient of the National Environment Award 2026."
- Change and replace the "Our Reach" tag in the index page to "Geographical Footprint" and also change the description as :
``` 
## Our Footprint Across Bangladesh
Since 1987, NACOM has implemented conservation and climate adaptation programs across 18 core districts in Bangladesh—from the coastal ecosystems of Cox’s Bazar to the haor wetlands of Sylhet.
```
and also change the Districs, Projects, Live Impact states to Districts, Total Projects, Community CBOs. 

- Under the "Development Partners" sections of the index page kindly change the "Trusted by organizations making real impact worldwide" text to "In partnership with government agencies, development partners, and research institutions across Bangladesh and globally"

- In the footer description replace the stock text and place this text "Nature Conservation Management (NACOM) is Bangladesh’s pioneer pro-environment NGO, founded in 1987 and recipient of the National Environment Award 2026. Dedicated to nature protection, biodiversity conservation, and community empowerment." remember those text should be justified. Also change the Contact informations in the footer : 
```
Contact Us
Flat-D2 & C5, House: 20-21, Road: 12, Block: F, Niketan, Gulshan-1, Dhaka-1212, Bangladesh
info@nacom.org
+88-02-41080301
+880 1713-443179
```

- Fix the Thematic working section cards those cards should point those specific project pages. So make it like that.

- In the Team page of the team member add this text "Showcasing the core program coordination, management, and research team representing NACOM's nationwide multidisciplinary workforce of 72 personnel." after the team heading of that page. kindly take the team information from this page /Nacom/Static/team.html then inspect and update the main team page from the database. 

- For Partners page take the informations from this static page /Nacom/Static/partner.html and update the main partners page from the database. all you need to update the informations and serial from the static page to the main partner page. 

- Inspect the Pasted image and see the red marked tag line. I want to add this tag line through the database. So in the admin dashboard features items before the Header title* add a field for Header Tag. that will added by admin and this will show in the red marked place of the index page. So refactor the featured items table and system.