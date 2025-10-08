(define-constant ERR-NOT-AUTHORIZED u100)
(define-constant ERR-INVALID-PROPOSAL u101)
(define-constant ERR-INVALID-AMOUNT u102)
(define-constant ERR-INVALID-RECIPIENT u103)
(define-constant ERR-INVALID-MILESTONE u104)
(define-constant ERR-MILESTONE-NOT-VERIFIED u105)
(define-constant ERR-ALREADY-RELEASED u106)
(define-constant ERR-FUNDS-INSUFFICIENT u107)
(define-constant ERR-PROPOSAL-NOT-ACTIVE u108)
(define-constant ERR-INVALID-TIMESTAMP u109)
(define-constant ERR-AUTHORITY-NOT-SET u110)
(define-constant ERR-INVALID-VERIFIER u111)
(define-constant ERR-DISBURSEMENT-NOT-FOUND u112)
(define-constant ERR-INVALID-STATUS u113)
(define-constant ERR-MAX-DISBURSEMENTS-EXCEEDED u114)
(define-constant ERR-INVALID-PERCENTAGE u115)
(define-constant ERR-INVALID-CURRENCY u116)
(define-constant ERR-INVALID-GRACE-PERIOD u117)
(define-constant ERR-INVALID-INTEREST-RATE u118)
(define-constant ERR-INVALID-LOCATION u119)
(define-constant ERR-INVALID-DESCRIPTION u120)

(define-data-var admin principal tx-sender)
(define-data-var authority-contract (optional principal) none)
(define-data-var max-disbursements uint u500)
(define-data-var disbursement-counter uint u0)
(define-data-var total-disbursed uint u0)
(define-data-var grace-period uint u7)
(define-data-var interest-rate uint u5)
(define-data-var currency (string-ascii 10) "STX")

(define-map disbursements
  uint
  {
    proposal-id: uint,
    amount: uint,
    recipient: principal,
    milestone-id: uint,
    verified: bool,
    released: bool,
    timestamp: uint,
    verifier: principal,
    status: (string-ascii 20),
    description: (string-utf8 200),
    location: (string-ascii 50),
    percentage: uint
  }
)

(define-map disbursement-by-proposal
  uint
  uint
)

(define-map verifiers principal bool)

(define-read-only (get-disbursement (id uint))
  (map-get? disbursements id)
)

(define-read-only (get-disbursement-by-proposal (proposal-id uint))
  (map-get? disbursement-by-proposal proposal-id)
)

(define-read-only (get-total-disbursed)
  (ok (var-get total-disbursed))
)

(define-read-only (is-verifier (who principal))
  (default-to false (map-get? verifiers who))
)

(define-private (validate-amount (amount uint))
  (if (> amount u0)
    (ok true)
    (err ERR-INVALID-AMOUNT))
)

(define-private (validate-recipient (recipient principal))
  (if (not (is-eq recipient tx-sender))
    (ok true)
    (err ERR-INVALID-RECIPIENT))
)

(define-private (validate-milestone (milestone uint))
  (if (> milestone u0)
    (ok true)
    (err ERR-INVALID-MILESTONE))
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
    (ok true)
    (err ERR-INVALID-TIMESTAMP))
)

(define-private (validate-percentage (pct uint))
  (if (and (> pct u0) (<= pct u100))
    (ok true)
    (err ERR-INVALID-PERCENTAGE))
)

(define-private (validate-currency (cur (string-ascii 10)))
  (if (or (is-eq cur "STX") (is-eq cur "USD"))
    (ok true)
    (err ERR-INVALID-CURRENCY))
)

(define-private (validate-grace-period (period uint))
  (if (<= period u30)
    (ok true)
    (err ERR-INVALID-GRACE-PERIOD))
)

(define-private (validate-interest-rate (rate uint))
  (if (<= rate u20)
    (ok true)
    (err ERR-INVALID-INTEREST-RATE))
)

(define-private (validate-location (loc (string-ascii 50)))
  (if (> (len loc) u0)
    (ok true)
    (err ERR-INVALID-LOCATION))
)

(define-private (validate-description (desc (string-utf8 200)))
  (if (> (len desc) u0)
    (ok true)
    (err ERR-INVALID-DESCRIPTION))
)

(define-private (is-authorized-org (who principal))
  (or (is-eq who (var-get admin)) (is-verifier who))
)

(define-private (has-sufficient-funds (amount uint))
  (ok true)
)

(define-public (set-authority-contract (contract principal))
  (begin
    (asserts! (is-eq tx-sender (var-get admin)) (err ERR-NOT-AUTHORIZED))
    (var-set authority-contract (some contract))
    (ok true)
  )
)

(define-public (add-verifier (who principal))
  (begin
    (asserts! (is-eq tx-sender (var-get admin)) (err ERR-NOT-AUTHORIZED))
    (map-set verifiers who true)
    (ok true)
  )
)

(define-public (remove-verifier (who principal))
  (begin
    (asserts! (is-eq tx-sender (var-get admin)) (err ERR-NOT-AUTHORIZED))
    (map-delete verifiers who)
    (ok true)
  )
)

(define-public (set-grace-period (new-period uint))
  (begin
    (asserts! (is-eq tx-sender (var-get admin)) (err ERR-NOT-AUTHORIZED))
    (try! (validate-grace-period new-period))
    (var-set grace-period new-period)
    (ok true)
  )
)

(define-public (set-interest-rate (new-rate uint))
  (begin
    (asserts! (is-eq tx-sender (var-get admin)) (err ERR-NOT-AUTHORIZED))
    (try! (validate-interest-rate new-rate))
    (var-set interest-rate new-rate)
    (ok true)
  )
)

(define-public (set-currency (new-cur (string-ascii 10)))
  (begin
    (asserts! (is-eq tx-sender (var-get admin)) (err ERR-NOT-AUTHORIZED))
    (try! (validate-currency new-cur))
    (var-set currency new-cur)
    (ok true)
  )
)

(define-public (request-disbursement
  (proposal-id uint)
  (amount uint)
  (recipient principal)
  (milestone-id uint)
  (description (string-utf8 200))
  (location (string-ascii 50))
  (percentage uint))
  (let ((id (var-get disbursement-counter)))
    (asserts! (is-authorized-org tx-sender) (err ERR-NOT-AUTHORIZED))
    (try! (validate-amount amount))
    (try! (validate-recipient recipient))
    (try! (validate-milestone milestone-id))
    (try! (validate-description description))
    (try! (validate-location location))
    (try! (validate-percentage percentage))
    (asserts! (< id (var-get max-disbursements)) (err ERR-MAX-DISBURSEMENTS-EXCEEDED))
    (map-set disbursements id
      {
        proposal-id: proposal-id,
        amount: amount,
        recipient: recipient,
        milestone-id: milestone-id,
        verified: false,
        released: false,
        timestamp: block-height,
        verifier: tx-sender,
        status: "pending",
        description: description,
        location: location,
        percentage: percentage
      }
    )
    (map-set disbursement-by-proposal proposal-id id)
    (var-set disbursement-counter (+ id u1))
    (print { event: "disbursement-requested", id: id, proposal-id: proposal-id })
    (ok id)
  )
)

(define-public (verify-milestone (id uint) (milestone-id uint))
  (let ((disb (map-get? disbursements id)))
    (match disb d
      (begin
        (asserts! (is-verifier tx-sender) (err ERR-INVALID-VERIFIER))
        (asserts! (is-eq (get milestone-id d) milestone-id) (err ERR-INVALID-MILESTONE))
        (asserts! (not (get verified d)) (err ERR-MILESTONE-NOT-VERIFIED))
        (map-set disbursements id (merge d { verified: true, status: "verified", timestamp: block-height }))
        (print { event: "milestone-verified", id: id, milestone-id: milestone-id })
        (ok true)
      )
      (err ERR-DISBURSEMENT-NOT-FOUND)
    )
  )
)

(define-public (release-funds (id uint))
  (let ((disb (map-get? disbursements id)))
    (match disb d
      (begin
        (asserts! (is-eq tx-sender (var-get admin)) (err ERR-NOT-AUTHORIZED))
        (asserts! (get verified d) (err ERR-MILESTONE-NOT-VERIFIED))
        (asserts! (not (get released d)) (err ERR-ALREADY-RELEASED))
        (try! (has-sufficient-funds (get amount d)))
        (map-set disbursements id (merge d { released: true, status: "released", timestamp: block-height }))
        (var-set total-disbursed (+ (var-get total-disbursed) (get amount d)))
        (print { event: "funds-released", id: id, amount: (get amount d) })
        (as-contract (stx-transfer? (get amount d) tx-sender (get recipient d)))
      )
      (err ERR-DISBURSEMENT-NOT-FOUND)
    )
  )
)

(define-public (cancel-disbursement (id uint))
  (let ((disb (map-get? disbursements id)))
    (match disb d
      (begin
        (asserts! (is-eq tx-sender (get verifier d)) (err ERR-NOT-AUTHORIZED))
        (asserts! (not (get released d)) (err ERR-ALREADY-RELEASED))
        (map-set disbursements id (merge d { status: "cancelled", timestamp: block-height }))
        (print { event: "disbursement-cancelled", id: id })
        (ok true)
      )
      (err ERR-DISBURSEMENT-NOT-FOUND)
    )
  )
)

(define-public (get-disbursement-count)
  (ok (var-get disbursement-counter))
)

(define-public (get-disbursement-status (id uint))
  (let ((disb (map-get? disbursements id)))
    (match disb d
      (ok (get status d))
      (err ERR-DISBURSEMENT-NOT-FOUND)
    )
  )
)