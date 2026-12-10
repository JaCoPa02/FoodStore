package com.ciiccstore.foodstore.guest.service;

import com.ciiccstore.foodstore.cart.entity.Cart;
import com.ciiccstore.foodstore.cart.repository.CartRepository;
import com.ciiccstore.foodstore.customer.UserAccount;
import com.ciiccstore.foodstore.guest.dto.GuestDataStatusResponse;
import com.ciiccstore.foodstore.guest.dto.GuestDataSyncResponse;
import com.ciiccstore.foodstore.guest.entity.GuestSession;
import com.ciiccstore.foodstore.order.Order;
import com.ciiccstore.foodstore.order.OrderRepository;
import com.ciiccstore.foodstore.security.email.EmailVerificationPurpose;
import com.ciiccstore.foodstore.security.email.EmailVerificationService;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class GuestDataSyncService {

    private static final String KEEP_ACCOUNT_CART = "KEEP_ACCOUNT_CART";
    private static final String KEEP_GUEST_CART = "KEEP_GUEST_CART";

    private final GuestSessionService guestSessionService;
    private final CartRepository cartRepository;
    private final OrderRepository orderRepository;
    private final EmailVerificationService emailVerificationService;

    public GuestDataSyncService(
            GuestSessionService guestSessionService,
            CartRepository cartRepository,
            OrderRepository orderRepository,
            EmailVerificationService emailVerificationService
    ) {
        this.guestSessionService = guestSessionService;
        this.cartRepository = cartRepository;
        this.orderRepository = orderRepository;
        this.emailVerificationService = emailVerificationService;
    }

    /**
     * True when the customer's email has already completed email verification
     * for guest data sync.
     */
    public boolean isSyncVerified(String email) {
        return emailVerificationService.isSyncVerified(email);
    }

    /**
     * Initiates email verification for guest data sync, sending a
     * verification code to the customer's email.
     */
    public void requireSyncVerification(String email) {
        emailVerificationService.initiateVerification(
                email, EmailVerificationPurpose.GUEST_SYNC
        );
    }

    // =========================================
    // CHECK GUEST DATA
    // =========================================

    @Transactional
    public GuestDataStatusResponse checkData(
            String guestSessionId,
            String cookieValue,
            UserAccount customer
    ) {
        GuestSession session =
                guestSessionService.validateAndGetSessionForUpdate(
                        guestSessionId,
                        cookieValue
                );

        boolean crossAccountClaim =
                session.getClaimedBy() != null
                        && !session.getClaimedBy().getId().equals(customer.getId());

        Cart guestCart = cartRepository
                .findByGuestSessionId(session.getId())
                .orElse(null);

        boolean cartWasKeptSeparate =
                session.isGuestCartKeptSeparate();

        boolean hasCart =
                guestCart != null && !cartWasKeptSeparate;

        boolean customerHasCart = cartRepository
                .findByCustomer_Id(customer.getId())
                .isPresent();

        List<Order> guestOrders = orderRepository
                .findAllByGuestIdAndCustomerIsNullOrderByCreatedAtDesc(
                        session.getId()
                );

        int ordersCount = guestOrders.size();

        boolean hasData = hasCart || ordersCount > 0;

        boolean cartConflict = crossAccountClaim || (hasCart && customerHasCart);

        boolean alreadySynchronized =
                session.getClaimedBy() != null
                        && session.getClaimedBy().getId().equals(customer.getId())
                        && !hasData;

        // Sync code required when the customer's email has not completed
        // email verification for guest data sync.
        boolean syncCodeRequired = !isSyncVerified(customer.getEmail());

        String message;

        if (crossAccountClaim) {
            message = "This guest session is claimed by another account. Choose which cart to keep.";
        } else if (cartConflict) {
            message = "Both your account cart and guest cart exist. Choose which cart to keep.";
        } else if (hasData) {
            message = "New guest data is available to synchronize.";
        } else {
            message = "There is no new guest data to synchronize.";
        }

        return new GuestDataStatusResponse(
                hasData,
                hasCart,
                ordersCount,
                alreadySynchronized,
                message,
                customerHasCart,
                cartConflict,
                syncCodeRequired
        );
    }

    // =========================================
    // SYNCHRONIZE GUEST DATA
    // =========================================

    @Transactional
    public GuestDataSyncResponse synchronize(
            String guestSessionId,
            String cookieValue,
            UserAccount customer,
            String cartChoice
    ) {
        if (!isSyncVerified(customer.getEmail())) {
            throw new SyncVerificationRequiredException(customer.getEmail());
        }

        GuestSession session =
                guestSessionService.validateAndGetSessionForUpdate(
                        guestSessionId,
                        cookieValue
                );

        Cart guestCart = cartRepository
                .findByGuestSessionId(session.getId())
                .orElse(null);

        List<Order> guestOrders = orderRepository
                .findAllByGuestIdAndCustomerIsNullOrderByCreatedAtDesc(
                        session.getId()
                );

        // A cart decision already made for this session
        // prevents the same guest cart from being offered again.
        Cart cartToSync = session.isGuestCartKeptSeparate()
                ? null
                : guestCart;

        boolean cartSynced = false;
        boolean customerHasCart = cartRepository
                .findByCustomer_Id(customer.getId())
                .isPresent();

        // Resolve a cart conflict only when both carts exist.
        if (cartToSync != null && customerHasCart) {

            if (KEEP_ACCOUNT_CART.equals(cartChoice)) {

                // Preserve both carts.
                // Remember the customer's decision.
                session.setGuestCartKeptSeparate(true);

            } else if (KEEP_GUEST_CART.equals(cartChoice)) {

                // Remove the existing account cart.
                // CascadeType.ALL and orphanRemoval=true on Cart.items
                // remove its associated cart items as well.
                Cart accountCart = cartRepository
                        .findByCustomer_Id(customer.getId())
                        .orElseThrow(() -> new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "Your account cart could not be found. Please refresh and try again."
                        ));

                cartRepository.delete(accountCart);
                cartRepository.flush();

                // Transfer the guest cart to the customer.
                cartToSync.setCustomer(customer);
                cartToSync.setGuestSessionId(null);

                cartRepository.save(cartToSync);

                session.setGuestCartKeptSeparate(false);
                cartSynced = true;

            } else {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Choose whether to keep your account cart or your guest cart."
                );
            }

        } else if (cartToSync != null) {

            // No conflict: transfer the guest cart normally.
            cartToSync.setCustomer(customer);
            cartToSync.setGuestSessionId(null);

            cartRepository.save(cartToSync);

            session.setGuestCartKeptSeparate(false);
            cartSynced = true;
        }

        // Transfer eligible guest orders even if the customer
        // chose to keep the existing account cart.
        for (Order order : guestOrders) {
            order.setCustomer(customer);
        }

        if (!guestOrders.isEmpty()) {
            orderRepository.saveAll(guestOrders);
        }

        boolean hasNewData =
                cartToSync != null || !guestOrders.isEmpty();

        if (!hasNewData) {
            return new GuestDataSyncResponse(
                    session.getClaimedBy() != null,
                    false,
                    0,
                    "There is no new guest data to synchronize."
            );
        }

        // Claim the session for this customer.
        // The same customer can synchronize new orders later.
        session.setClaimedBy(customer);
        session.setClaimedAt(LocalDateTime.now());

        String message;

        if (cartToSync != null
                && KEEP_ACCOUNT_CART.equals(cartChoice)
                && customerHasCart) {

            message = "Your account cart was kept. Your guest cart remains unchanged, and your guest orders were synchronized.";

        } else if (cartSynced && !guestOrders.isEmpty()) {

            message = "Your guest cart and orders were synchronized successfully.";

        } else if (cartSynced) {

            message = "Your guest cart was synchronized successfully.";

        } else {

            message = "Your guest orders were synchronized successfully.";
        }

        return new GuestDataSyncResponse(
                false,
                cartSynced,
                guestOrders.size(),
                message
        );
    }

}