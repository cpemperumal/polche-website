/* =====================================================================
   COLLECTION PLACES, SOUTH INDIA
   Each place is one line. To start collecting in a place, change
   status: "no" to status: "yes" and add its collection point(s).
   To add a place, copy a line inside the right state and change the name.
   Keep the commas between lines.

   status:  "yes" = we collect samples there now
            "no"  = not yet
   also:    other spellings or district names, so the PIN code finder
            can recognise the place (optional)
   points:  collection points, only needed where status is "yes"
   ===================================================================== */

var POLCHE_PLACES = [
  { state: "Tamil Nadu", type: "State", places: [
    { name: "Madurai", status: "yes", points: [
        { name: "Pôlche Oncology, Madurai",
          address: "5/6-A, Vilacheri Main Road, Madurai South, Madurai, Tamil Nadu 625006",
          hours: "Monday to Saturday, 8:00 AM to 6:00 PM",
          mapLink: "https://www.google.com/maps/search/?api=1&query=5%2F6-A+Vilacheri+Main+Road+Madurai+625006" } ] },
    { name: "Ariyalur", status: "no" },
    { name: "Chengalpattu", status: "no" },
    { name: "Chennai", status: "no" },
    { name: "Coimbatore", status: "no" },
    { name: "Cuddalore", status: "no" },
    { name: "Dharmapuri", status: "no" },
    { name: "Dindigul", status: "no" },
    { name: "Erode", status: "no" },
    { name: "Kallakurichi", status: "no" },
    { name: "Kancheepuram", status: "no", also: ["Kanchipuram"] },
    { name: "Kanyakumari", status: "no", also: ["Kanniyakumari", "Nagercoil"] },
    { name: "Karur", status: "no" },
    { name: "Krishnagiri", status: "no" },
    { name: "Mayiladuthurai", status: "no" },
    { name: "Nagapattinam", status: "no" },
    { name: "Namakkal", status: "no" },
    { name: "Nilgiris (Ooty)", status: "no", also: ["The Nilgiris", "Nilgiris", "Ooty", "Udhagamandalam"] },
    { name: "Perambalur", status: "no" },
    { name: "Pudukkottai", status: "no" },
    { name: "Ramanathapuram", status: "no", also: ["Ramnad"] },
    { name: "Ranipet", status: "no" },
    { name: "Salem", status: "no" },
    { name: "Sivaganga", status: "no", also: ["Sivagangai"] },
    { name: "Tenkasi", status: "no" },
    { name: "Thanjavur", status: "no" },
    { name: "Theni", status: "no" },
    { name: "Thoothukudi", status: "no", also: ["Tuticorin", "Thoothukkudi"] },
    { name: "Tiruchirappalli", status: "no", also: ["Trichy", "Tiruchirapalli", "Tiruchchirappalli"] },
    { name: "Tirunelveli", status: "no" },
    { name: "Tirupathur", status: "no", also: ["Tirupattur"] },
    { name: "Tiruppur", status: "no", also: ["Tirupur"] },
    { name: "Tiruvallur", status: "no", also: ["Thiruvallur"] },
    { name: "Tiruvannamalai", status: "no", also: ["Thiruvannamalai"] },
    { name: "Tiruvarur", status: "no", also: ["Thiruvarur"] },
    { name: "Vellore", status: "no" },
    { name: "Viluppuram", status: "no", also: ["Villupuram"] },
    { name: "Virudhunagar", status: "no" }
  ]},
  { state: "Kerala", type: "State", places: [
    { name: "Thiruvananthapuram", status: "no", also: ["Trivandrum"] },
    { name: "Kollam", status: "no", also: ["Quilon"] },
    { name: "Pathanamthitta", status: "no" },
    { name: "Alappuzha", status: "no", also: ["Alleppey"] },
    { name: "Kottayam", status: "no" },
    { name: "Idukki", status: "no" },
    { name: "Kochi (Ernakulam)", status: "no", also: ["Ernakulam", "Kochi", "Cochin"] },
    { name: "Thrissur", status: "no", also: ["Trichur"] },
    { name: "Palakkad", status: "no", also: ["Palghat"] },
    { name: "Malappuram", status: "no" },
    { name: "Kozhikode", status: "no", also: ["Calicut"] },
    { name: "Wayanad", status: "no" },
    { name: "Kannur", status: "no", also: ["Cannanore"] },
    { name: "Kasaragod", status: "no" }
  ]},
  { state: "Karnataka", type: "State", places: [
    { name: "Bengaluru", status: "no", also: ["Bangalore", "Bengaluru Urban", "Bangalore Urban", "Bangalore Rural", "Bengaluru Rural"] },
    { name: "Mysuru", status: "no", also: ["Mysore"] },
    { name: "Mangaluru", status: "no", also: ["Mangalore", "Dakshina Kannada"] },
    { name: "Udupi", status: "no" },
    { name: "Hubballi-Dharwad", status: "no", also: ["Hubli", "Dharwad"] },
    { name: "Belagavi", status: "no", also: ["Belgaum"] },
    { name: "Kalaburagi", status: "no", also: ["Gulbarga"] },
    { name: "Ballari", status: "no", also: ["Bellary"] },
    { name: "Vijayapura", status: "no", also: ["Bijapur"] },
    { name: "Shivamogga", status: "no", also: ["Shimoga"] },
    { name: "Tumakuru", status: "no", also: ["Tumkur"] },
    { name: "Davanagere", status: "no" },
    { name: "Hassan", status: "no" }
  ]},
  { state: "Andhra Pradesh", type: "State", places: [
    { name: "Visakhapatnam", status: "no", also: ["Vizag", "Vishakhapatnam"] },
    { name: "Vijayawada", status: "no", also: ["Krishna", "NTR"] },
    { name: "Guntur", status: "no" },
    { name: "Nellore", status: "no", also: ["Sri Potti Sriramulu Nellore", "SPSR Nellore"] },
    { name: "Tirupati", status: "no" },
    { name: "Chittoor", status: "no" },
    { name: "Kurnool", status: "no" },
    { name: "Kakinada", status: "no", also: ["East Godavari"] },
    { name: "Rajamahendravaram (Rajahmundry)", status: "no", also: ["Rajahmundry", "Rajamahendravaram"] },
    { name: "Eluru", status: "no", also: ["West Godavari"] },
    { name: "Anantapur", status: "no", also: ["Anantapuramu", "Ananthapur"] },
    { name: "Kadapa", status: "no", also: ["Cuddapah", "YSR", "Y.S.R."] },
    { name: "Ongole", status: "no", also: ["Prakasam"] },
    { name: "Srikakulam", status: "no" },
    { name: "Vizianagaram", status: "no" }
  ]},
  { state: "Telangana", type: "State", places: [
    { name: "Hyderabad", status: "no", also: ["Rangareddy", "Ranga Reddy", "Medchal", "Medchal-Malkajgiri"] },
    { name: "Warangal", status: "no", also: ["Hanamkonda"] },
    { name: "Karimnagar", status: "no" },
    { name: "Nizamabad", status: "no" },
    { name: "Khammam", status: "no" },
    { name: "Mahabubnagar", status: "no", also: ["Mahbubnagar"] },
    { name: "Nalgonda", status: "no" },
    { name: "Adilabad", status: "no" },
    { name: "Siddipet", status: "no" },
    { name: "Sangareddy", status: "no", also: ["Medak"] }
  ]},
  { state: "Puducherry", type: "Union Territory", places: [
    { name: "Puducherry", status: "no", also: ["Pondicherry"] },
    { name: "Karaikal", status: "no" },
    { name: "Mahe", status: "no" },
    { name: "Yanam", status: "no" }
  ]},
  { state: "Lakshadweep", type: "Union Territory", places: [
    { name: "Kavaratti", status: "no", also: ["Lakshadweep"] }
  ]},
  { state: "Andaman and Nicobar Islands", type: "Union Territory", places: [
    { name: "Sri Vijaya Puram (Port Blair)", status: "no", also: ["Port Blair", "South Andaman", "Sri Vijaya Puram"] },
    { name: "Nicobar", status: "no", also: ["Car Nicobar"] },
    { name: "North and Middle Andaman", status: "no", also: ["Mayabunder"] }
  ]}
];
