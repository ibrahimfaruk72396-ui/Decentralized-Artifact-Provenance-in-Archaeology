;; Artifact Registry Contract
;; Clarity v2
;; Manages registration, metadata, and status updates for archaeological artifacts

;; Error codes
(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-ID u101)
(define-constant ERR-ALREADY-REGISTERED u102)
(define-constant ERR-INVALID-STATUS u103)
(define-constant ERR-INVALID-METADATA u104)
(define-constant ERR-NOT-FOUND u105)
(define-constant ERR-ZERO-ADDRESS u106)

;; Artifact status enum
(define-constant STATUS-DISCOVERED u0)
(define-constant STATUS-EXCAVATED u1)
(define-constant STATUS-ANALYZED u2)
(define-constant STATUS-STORED u3)
(define-constant STATUS-DISPLAYED u4)

;; Contract state
(define-data-var admin principal tx-sender)
(define-data-var artifact-counter uint u0)
(define-data-var paused bool false)

;; Data structures
(define-map artifacts
  { artifact-id: (buff 32) }
  {
    site: (string-ascii 100),
    discovery-date: uint,
    description: (string-ascii 500),
    material: (string-ascii 50),
    status: uint,
    registered-by: principal,
    last-updated: uint
  }
)

(define-map authorized-users principal bool)

;; Event logging
(define-data-var last-event-id uint u0)
(define-map events
  { event-id: uint }
  {
    artifact-id: (buff 32),
    event-type: (string-ascii 50),
    initiator: principal,
    timestamp: uint,
    details: (string-ascii 200)
  }
)

;; Private helper: is-admin
(define-private (is-admin)
  (is-eq tx-sender (var-get admin))
)

;; Private helper: ensure not paused
(define-private (ensure-not-paused)
  (asserts! (not (var-get paused)) (err ERR-PAUSED))
)

;; Private helper: is-authorized
(define-private (is-authorized (user principal))
  (or (is-admin) (default-to false (map-get? authorized-users user)))
)

;; Private helper: validate metadata
(define-private (validate-metadata (site (string-ascii 100)) (description (string-ascii 500)) (material (string-ascii 50)))
  (and
    (> (len site) u0)
    (> (len description) u0)
    (> (len material) u0)
  )
)

;; Private helper: generate artifact ID
(define-private (generate-artifact-id)
  (let
    (
      (counter (var-get artifact-counter))
      (hash-input (concat (unwrap-panic (principal-to-buff tx-sender)) (unwrap-panic (int-to-buff counter))))
    )
    (begin
      (var-set artifact-counter (+ counter u1))
      (sha256 hash-input)
    )
  )
)

;; Private helper: log event
(define-private (log-event (artifact-id (buff 32)) (event-type (string-ascii 50)) (details (string-ascii 200)))
  (let
    (
      (event-id (var-get last-event-id))
    )
    (begin
      (map-set events
        { event-id: event-id }
        {
          artifact-id: artifact-id,
          event-type: event-type,
          initiator: tx-sender,
          timestamp: block-height,
          details: details
        }
      )
      (var-set last-event-id (+ event-id u1))
      (ok true)
    )
  )
)

;; Transfer admin rights
(define-public (transfer-admin (new-admin principal))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (asserts! (not (is-eq new-admin 'SP000000000000000000002Q6VF78)) (err ERR-ZERO-ADDRESS))
    (var-set admin new-admin)
    (ok true)
  )
)

;; Pause/unpause contract
(define-public (set-paused (pause bool))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (var-set paused pause)
    (ok pause)
  )
)

;; Add authorized user
(define-public (add-authorized-user (user principal))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (asserts! (not (is-eq user 'SP000000000000000000002Q6VF78)) (err ERR-ZERO-ADDRESS))
    (map-set authorized-users user true)
    (ok true)
  )
)

;; Remove authorized user
(define-public (remove-authorized-user (user principal))
  (begin
    (asserts! (is-admin) (err ERR-NOT-AUTHORIZED))
    (map-delete authorized-users user)
    (ok true)
  )
)

;; Register a new artifact
(define-public (register-artifact (site (string-ascii 100)) (description (string-ascii 500)) (material (string-ascii 50)))
  (begin
    (ensure-not-paused)
    (asserts! (is-authorized tx-sender) (err ERR-NOT-AUTHORIZED))
    (asserts! (validate-metadata site description material) (err ERR-INVALID-METADATA))
    (let
      (
        (artifact-id (generate-artifact-id))
      )
      (asserts! (is-none (map-get? artifacts { artifact-id: artifact-id })) (err ERR-ALREADY-REGISTERED))
      (map-set artifacts
        { artifact-id: artifact-id }
        {
          site: site,
          discovery-date: block-height,
          description: description,
          material: material,
          status: STATUS-DISCOVERED,
          registered-by: tx-sender,
          last-updated: block-height
        }
      )
      (try! (log-event artifact-id "register" "Artifact registered"))
      (ok artifact-id)
    )
  )
)

;; Update artifact status
(define-public (update-artifact-status (artifact-id (buff 32)) (new-status uint))
  (begin
    (ensure-not-paused)
    (asserts! (is-authorized tx-sender) (err ERR-NOT-AUTHORIZED))
    (asserts!
      (or
        (is-eq new-status STATUS-DISCOVERED)
        (is-eq new-status STATUS-EXCAVATED)
        (is-eq new-status STATUS-ANALYZED)
        (is-eq new-status STATUS-STORED)
        (is-eq new-status STATUS-DISPLAYED)
      )
      (err ERR-INVALID-STATUS)
    )
    (match (map-get? artifacts { artifact-id: artifact-id })
      artifact
      (begin
        (map-set artifacts
          { artifact-id: artifact-id }
          (merge artifact { status: new-status, last-updated: block-height })
        )
        (try! (log-event artifact-id "status-update" (concat "Status updated to " (int-to-ascii new-status))))
        (ok true)
      )
      (err ERR-NOT-FOUND)
    )
  )
)

;; Update artifact metadata
(define-public (update-artifact-metadata (artifact-id (buff 32)) (site (string-ascii 100)) (description (string-ascii 500)) (material (string-ascii 50)))
  (begin
    (ensure-not-paused)
    (asserts! (is-authorized tx-sender) (err ERR-NOT-AUTHORIZED))
    (asserts! (validate-metadata site description material) (err ERR-INVALID-METADATA))
    (match (map-get? artifacts { artifact-id: artifact-id })
      artifact
      (begin
        (map-set artifacts
          { artifact-id: artifact-id }
          (merge artifact { site: site, description: description, material: material, last-updated: block-height })
        )
        (try! (log-event artifact-id "metadata-update" "Metadata updated"))
        (ok true)
      )
      (err ERR-NOT-FOUND)
    )
  )
)

;; Read-only: get artifact details
(define-read-only (get-artifact (artifact-id (buff 32)))
  (match (map-get? artifacts { artifact-id: artifact-id })
    artifact (ok artifact)
    (err ERR-NOT-FOUND)
  )
)

;; Read-only: get event details
(define-read-only (get-event (event-id uint))
  (match (map-get? events { event-id: event-id })
    event (ok event)
    (err ERR-NOT-FOUND)
  )
)

;; Read-only: get admin
(define-read-only (get-admin)
  (ok (var-get admin))
)

;; Read-only: check if paused
(define-read-only (is-paused)
  (ok (var-get paused))
)

;; Read-only: check if user is authorized
(define-read-only (is-user-authorized (user principal))
  (ok (default-to false (map-get? authorized-users user)))
)

;; Read-only: get artifact counter
(define-read-only (get-artifact-counter)
  (ok (var-get artifact-counter))
)