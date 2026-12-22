FROM golang:1.23-alpine AS build
WORKDIR /src
RUN apk add --no-cache ca-certificates
COPY go.mod go.sum ./
RUN go mod download && go mod verify
COPY . .
RUN CGO_ENABLED=0 go build -mod=readonly -trimpath -ldflags="-s -w" -o /out/degame-sfu .

FROM alpine:3.21
RUN apk add --no-cache ca-certificates && addgroup -S degame && adduser -S -G degame degame
COPY --from=build /out/degame-sfu /usr/local/bin/degame-sfu
USER degame
EXPOSE 8080/tcp
EXPOSE 10000-10100/udp
ENTRYPOINT ["/usr/local/bin/degame-sfu"]
