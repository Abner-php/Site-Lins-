FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "jdbc_url=\"${DATABASE_URL:-jdbc:postgresql://localhost:5432/jonaslins}\"; case \"$jdbc_url\" in postgresql://*) jdbc_url=\"jdbc:$jdbc_url\" ;; esac; exec java -Dserver.port=\"${PORT:-8080}\" -jar app.jar --spring.datasource.url=\"$jdbc_url\""]
