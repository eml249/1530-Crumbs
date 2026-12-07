# Seat Saver 
A repository for our 1530 Project, Seat Saver. Seat saver is meant to help Pitt students find open study spaces around campus, whether that be an open space or private room. 

Team Members:
- Erik Lehmann (eml249@pitt.edu)
- Noah Schaab (nms170@pitt.edu)
- Jared Young (jjy23@pitt.edu)
- Jack Carfrey (jac961@pitt.edu)
- Thanh Mai (btm100@pitt.edu) 

## Tech stack

| Layer | Technology | Why we're using it |
| --- | --- | --- |
| Languages | JavaScript,  HTML/CSS, SQL | HTML and CSS are basically required for frontend development, and some members have experience in it, JavaScript allows us to limit the amount of languages we are using by implementing Node.js. |
| Frontend | React.js | Some team members have experience, and it has good documentation and is easy to deploy. It also has good performance and should easily be able to match the 5 second response time requested in the Sprint 3 design goal. |
| Backend | Node.js | We have people who have used it and want to learn it. It also allows us to focus on just JavaScript for the front and back end instead of having to switch to another language like python or java. |
| Database | MongoDB | Learned about this program in class, some members are willing to learn it for the project. It also meets our security requirements from the sprint 3 design goals, with good authentication and security customization allowing for different accounts with different access levels that can be created and maintained.  |
| External Services (planned) | Pitt EMS API or Pitt API if we can get permission. | They have data that would be useful to us. |
| Deployment / Hosting (planned) | BunX (team's proposed option) | Easy way to host a website, Jared learned it during steelhacks this year. This may be implemented later as we do not need it at the moment. |

The current code does not use BunX, but may be implemented in the future. 

## Architecture 
### Subsystem Decomposition
![Sprint 3 subsystem decomposition](UML_Sprint_3_fin.jpg)
### Deployment Diagram 
![Sprint 4 deployment diagram](UML_Deployment_Sprint4.drawio.png)
### Repository Structure 
The viewer's `features/buildings/` folder (most) corresponds to Building Management and Student UI. 
Its server and database model support the Database subsystem. 
The other planned subsystems have yet to be implemented. 

## To Run The Skeleton
### Prerequisites 
- Node.js v24.14.0
- npm 11.9.0

### 1. Clone the repository 
```bash
git clone https://github.com/eml249/1530-Crumbs.git
cd 1530-Crumbs
```

### 2. Configure the viewer's environment 
From the root of the repository, copy the environment file. 
```bash
cd viewer
cp server/.env.example server/.env
```
The copied file should contain the following:
```dotenv
READ_MONGODB_URI="mongodb+srv://readUser:xEWD4vRoNpuatDUe@crumbs1530.9q4u14v.mongodb.net/test?retryWrites=true&w=majority"

# Used only by the booking routes to create and cancel bookings.
# Same cluster and database as above, but a different user that has readWrite on "test".
WRITE_MONGODB_URI="mongodb+srv://writeUser:T0eVUBgW1VftGkId@crumbs1530.9q4u14v.mongodb.net/test?retryWrites=true&w=majority"

PORT=5001

# Signs the sign-in cookie. Any long random string works. If it is left empty, a random one is
# made at start-up, which signs everyone out whenever the server restarts.
SESSION_SECRET=
```

### 3. Install Dependencies 
While still inside `viewer/`, run: 
```bash 
npm run setup
```
This should install the needed dependencies for `viewer/server/` and /`viewer/client/`. 
### 4. Start the Viewer 
Run: 
```bash
npm run dev
```
This starts both the viewer backend and frontend simultaneously, and usually runs on **http://localhost:5174** in a web browser. The backend should be running on **port 5001.** The terminal must remain open while using the viewer, and can be terminated using **Ctrl+C**. 
### 5. Confirm It's Running 
Open **http://localhost:5174** and ensure you see the Buildings page. You may browse the buildings and rooms and filter them. 

## Current Features

### View Buildings
Students can browse buildings across Pitt's campus and filter them by classification and congestion level by accessing the "Buildings" tab. Filtering is available, too. 

### View Study Rooms
Students can browse study rooms, search by room name or number, and filter by building, availability, congestion, and data source. Rooms can also be sorted by capacity, name, building, or congestion level.

### Find Less Congested Study Spaces 
Students can view congestion levels for buildings and study rooms. Congestion is categorized as Low, Moderate, High, or Unknown. Students can filter rooms by congestion level or sort rooms from least to most congested to help find quieter study spaces.

Congestion values currently use mock data for demonstration purposes and do not reflect real-time occupancy.

### View Rooms by Building
Students can view study rooms grouped by their respective buildings. Room information includes room number, capacity, availability, congestion, and data source.

### Account Sign-In
Students can sign in using one of the provided demonstration accounts to access booking functionality. (Authentication through Pitt's single sign-on system has not yet been implemented.)

### View Booking Details 
Signed-in students can view their upcoming and past bookings under the My Bookings tab. Each booking displays information about the reserved room, location, and reservation time. By using a demo account, this may be accomplished. 

### Book a Room
Students can select a room from the Rooms page and proceed to the booking screen. Students must be signed in to make a reservation.

### Cancel a Booking (US1)
Students can cancel an upcoming booking through the My Bookings page. A confirmation prompt is displayed before the booking is canceled.

### Current Limitations
- Congestion information is simulated rather than retrieved from a live occupancy service.
- Authentication currently uses demonstration accounts rather than Pitt credentials.
- Some building and room information is placeholder data.

## Acknowledgements 
Generative AI was used as a code assistant while developing our systems.

