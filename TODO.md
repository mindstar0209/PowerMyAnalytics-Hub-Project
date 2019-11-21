# TODO

#### NOTE
Assignments will be done in descending order. 

## Application
- [x] **UI ::** Build Header
- [x] **UI ::** Build Footer
- [x] **UI ::** Build Organization Tabs
- [x] Sign in with Google
- [x] Create an organization on first login
- [x] Update organization's user public data on organization's `users` change
- [x] Handle Global Routing
- [x] Handle Organization Routing
- [x] Track user's events with custom event params
- [x] Set Organization Name
- [x] User Typings
- [x] Organization Typings
- [x] Initialize Express env for http calls
- [x] Redirect auth to organizations on successful registration + login
- [ ] Add Member (see below)
  ###### Prerequisites:
  - [x] **UI ::** Build Members
  - [ ] **UI ::** Build Organizations Notifications
  - [ ] **UI ::** Build Profile Notifications (for now will be on top of organizations router)
  - [ ] Notifications Typings
    ```
    type Notification = InvitationNotification | RemovalNotification
    
    interface InvitationNotification extends BasicNotification {
      type: 'invitation'
      user: Reference
      organization: Reference
      response?: boolean | undefined
      organizationDismiss?: boolean | undefined
    }
    
    interface RemovalNotification extends BasicNotification {
      type: 'removal'
      user: Reference
      organization: Reference
      userDismiss?: boolean | undefined
    }
        
    // `user` is not in `BasicNotification` because in the future, we might want
    // to send some notifcations to organizations only.
    interface BasicNotification {
      createdAt: Timestamp
      updatedAt: Timestamp
    }
    ```
  ###### On Submit:
  - [ ] Send HTTP request to `organizations/{organizationId}/invite/{userId}`
  - [ ] Create Auth Middleware
  - [ ] Create Organization Middleware
    - [ ] Check if organization exists
    - [ ] Check if user is allowed to add member (owner permission)
  - [ ] Check if email exists
  - [ ] Create a new invitation document (organization, user, timestamps)
  - [ ] Respond with 200 OK
  ###### On Profile
  - [ ] Listen to collection('notifications', for the current user)
  - [ ] Update  Accept/Decline
  ###### On Dashboard:
   - [ ] Listen to collection('notifications', from the organization)
   - [ ] On Accept, show success bar with dismiss
   - [ ] On Decline, show failure bar with dismiss
   - [ ] On Dismiss, update document
  ###### Background Functions
  - [ ] onUpdate(`notifications/{id}`, `{organizationDismiss = true}`) -> Delete Document
- [ ] **UI ::** Build Billings
- [ ] **UI ::** Build My Connectors
- [ ] **UI ::** Build Available Connectors
- [ ] Remove Member
  - [ ] **UI ::** Build Members
    - [ ] Input title (default => Are you sure?)
    - [ ] Input description (default => null)
    - [ ] Output approve
    - [ ] Output cancel
  - [ ] Send HTTP request to `organizations/{organizationId}/members/{memberId}/remove`
  - [ ] Send `RemovalNotification` to user
- [ ] Prevent Duplicate Cloud Functions Events helper
- [ ] Change Organization Name
- [ ] Set Analytics Page title for event `page_title`

 ## Firestore Rules
 - [ ] `/users` [get, list, create, update, delete]
 - [ ] `/organizations` [get, list, create, update, delete]
 - [ ] `/notifications` [get, list, create, update, delete]
